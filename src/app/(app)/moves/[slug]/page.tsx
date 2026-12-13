"use client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { useState } from "react";
import { Hero } from "@/components/media";
import { BackButton, Card, Chip, cx, Dots, Empty, ErrorText, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useMoveProgress } from "@/lib/data";
import { useCollection, useDoc } from "@/lib/hooks";
import { isStaff, MOVE_STATUS_LABEL, type Move, type MoveStatus } from "@/lib/types";
import { mediaKind } from "@/lib/youtube";

export default function MovePage() {
  const { slug } = useParams<{ slug: string }>();
  const move = useDoc<Move>(`moves/${slug}`);
  const { role } = useAuth();
  // A draft move stays reachable from a program step that uses it (?from=step), not from the library.
  const fromStep = useSearchParams().get("from") === "step";
  const all = useCollection<Move>("moves", [], "all");
  const progress = useMoveProgress();
  const [saving, setSaving] = useState<MoveStatus | null>(null);
  const [error, setError] = useState("");

  if (move.loading) return <Spinner className="min-h-dvh items-center" />;
  if (!move.data || (move.data.status !== "published" && !isStaff(role) && !fromStep)) return <div className="p-5"><BackButton href="/moves" /><Empty title="Move not found" /></div>;
  const m = move.data;
  const status = progress.byMove.get(m.id) ?? "not_started";
  const names = new Map(all.data.map((x) => [x.id, x.name]));
  // Links only to moves this person can open: dancers don't get links to draft moves.
  const bySlug = new Map(all.data.filter((x) => isStaff(role) || x.status === "published").map((x) => [x.id, x]));
  const nameOf = (s: string) => names.get(s) ?? s;

  async function setStatus(s: MoveStatus) {
    setSaving(s);
    setError("");
    try {
      await api("/api/moves/status", { moveId: m.id, status: s });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  }

  const kind = mediaKind(m.thumbnailUrl);
  return (
    <div className="pb-12">
      <Hero image={m.thumbnailUrl} clipUrl={m.clipUrl} caption={m.thumbnailCredit} height={m.thumbnailUrl ? 260 : 140}>
        <div className="absolute left-5 top-4"><BackButton href="/moves" /></div>
        {kind && <span className="absolute bottom-9 left-5 rounded-md bg-accent/85 px-1.5 py-0.5 text-[10px] font-bold text-white">{kind}</span>}
      </Hero>
      <div className="px-5 pt-5">
        <div className="text-[12px] font-bold uppercase tracking-wide text-fire-text">
          {m.family}{m.curriculumLevel ? ` · ${m.curriculumLevel}` : ""}
        </div>
        <h1 className="mt-1 text-[34px] font-bold leading-tight">{m.name}</h1>
        {m.otherNames?.length > 0 && <p className="text-[14px] text-muted">Also called {m.otherNames.join(", ")}</p>}
        <div className="mt-2 flex items-center gap-3">
          <Chip tone="sun">{m.family}</Chip>
          <Dots value={m.difficulty} />
          <span className="text-[13px] text-muted">{m.difficulty} / 5</span>
        </div>
        {m.description && <p className="mt-3 text-[16px]">{m.description}</p>}

        <div className="mt-5 grid grid-cols-3 gap-1 rounded-[12px] bg-surface-2 p-1">
          {(["not_started", "learning", "got_it"] as MoveStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              disabled={!!saving}
              className={cx("h-10 rounded-[10px] text-[15px] font-semibold", status === s ? "bg-accent text-on-accent" : "text-muted")}
            >
              {MOVE_STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        <ErrorText>{error}</ErrorText>

        {m.howToSteps?.length > 0 && (
          <Section title="How to">
            <ol className="flex flex-col gap-3">
              {m.howToSteps.map((s, i) => (
                <li key={i} className="flex gap-3 text-[15px]">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </Section>
        )}
        {m.cues?.length > 0 && (
          <Section title="Cues">
            <div className="flex flex-wrap gap-2">{m.cues.map((c) => <Chip key={c} tone="sun" className="h-auto min-h-7 whitespace-normal py-1">{c}</Chip>)}</div>
          </Section>
        )}
        {m.commonMistakes?.length > 0 && (
          <Section title="Common mistakes">
            <ul className="flex flex-col gap-2">
              {m.commonMistakes.map((c) => (
                <li key={c} className="flex items-start gap-3 text-[15px]"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-danger" />{c}</li>
              ))}
            </ul>
          </Section>
        )}
        {m.safety && (
          <div className="mt-6 rounded-[12px] bg-fire-soft p-4">
            <div className="text-[14px] font-bold text-fire-text">Safety</div>
            <p className="mt-1 text-[15px]">{m.safety}</p>
          </div>
        )}
        {m.drills?.length > 0 && (
          <Section title="Drills">
            <Card className="divide-y divide-border">
              {m.drills.map((d) => <div key={d} className="px-4 py-3 text-[15px]">{d}</div>)}
            </Card>
          </Section>
        )}
        {(m.prerequisites?.length > 0 || m.leadsInto?.length > 0) && (
          <Section title="Path">
            <div className="grid grid-cols-2 gap-3">
              <PathCard title="Learn first" items={m.prerequisites} bySlug={bySlug} nameOf={nameOf} />
              <PathCard title="Leads into" items={m.leadsInto} bySlug={bySlug} nameOf={nameOf} />
            </div>
          </Section>
        )}
        {m.relatedMoves?.length > 0 && (
          <Section title="Related">
            <div className="flex flex-wrap gap-2">
              {m.relatedMoves.map((r) => bySlug.has(r) ? (
                <Link key={r} href={`/moves/${r}`}><Chip tone="outline">{nameOf(r)}</Chip></Link>
              ) : <Chip key={r} tone="outline">{r}</Chip>)}
            </div>
          </Section>
        )}
        {m.variations?.length > 0 && (
          <Section title="Variations">
            <p className="text-[15px] text-muted">{m.variations.map(nameOf).join(" · ")}</p>
          </Section>
        )}
        {m.history && (
          <Section title="History">
            <p className="text-[15px] text-muted">{m.history}</p>
          </Section>
        )}
        {(m.creditedTo || m.sources?.length > 0) && (
          <Section title="Sources">
            {m.creditedTo && <p className="text-[14px] text-muted">Credited to {m.creditedTo}</p>}
            <ul className="mt-1 flex flex-col gap-1 text-[13px] text-muted">
              {m.sources.map((s) => (
                <li key={s} className="break-words">{/^https?:\/\//.test(s) ? <a href={s} target="_blank" rel="noopener noreferrer" className="underline">{s}</a> : s}</li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-[17px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

function PathCard({ title, items, bySlug, nameOf }: { title: string; items: string[]; bySlug: Map<string, Move>; nameOf: (s: string) => string }) {
  return (
    <Card className="p-3">
      <div className="text-[12px] text-muted">{title}</div>
      {(items ?? []).length === 0 ? <div className="mt-1 text-[14px] text-muted">—</div> : items.map((s) =>
        bySlug.has(s) ? (
          <Link key={s} href={`/moves/${s}`} className="mt-1 flex items-center justify-between text-[14px] font-semibold">{nameOf(s)} <ChevronRight className="size-4" /></Link>
        ) : <div key={s} className="mt-1 text-[14px] font-semibold">{s}</div>,
      )}
    </Card>
  );
}
