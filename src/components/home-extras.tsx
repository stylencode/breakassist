"use client";
import { ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Card, Chip, cx, DifficultyChip, Dots } from "@/components/ui";
import { formatDay, toMillis } from "@/lib/hooks";
import { CONFIDENCE, type Move, type MoveStatus, type PracticeLog, type Program } from "@/lib/types";
import { programCover } from "@/lib/program-cover";

const DAY = 86_400_000;
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Mon–Sun of the current week; a filled dot for each day with at least one logged session. */
export function WeekStrip({ logTimes }: { logTimes: number[] }) {
  const today = startOfDay(Date.now());
  const monday = today - ((new Date(today).getDay() + 6) % 7) * DAY;
  const days = Array.from({ length: 7 }, (_, i) => monday + i * DAY);
  const practised = new Set(logTimes.map(startOfDay));
  const count = days.filter((d) => practised.has(d)).length;
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-bold">Practice days this week</h3>
          <p className="text-[13px] text-muted">A 🔥 for every day you log a session</p>
        </div>
        <Chip tone={count ? "fire" : "neutral"} className="h-7 shrink-0 text-[13px]">{count} of 7 days</Chip>
      </div>
      <Card className="p-4">
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {days.map((d) => {
          const done = practised.has(d);
          const isToday = d === today;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span className={cx("text-[11px] font-semibold uppercase", isToday ? "text-text" : "text-muted")}>
                {new Date(d).toLocaleDateString(undefined, { weekday: "narrow" })}
              </span>
              <span
                className={cx(
                  "flex size-9 items-center justify-center rounded-full text-[13px] font-semibold",
                  done ? "bg-accent text-on-accent" : d > today ? "bg-surface-2 text-muted/60" : "bg-surface-2 text-muted",
                  isToday && !done && "ring-2 ring-text",
                )}
              >
                {done ? "🔥" : new Date(d).getDate()}
              </span>
            </div>
          );
        })}
      </div>
      </Card>
    </section>
  );
}

/** One published move per day, the same for everyone that day. */
export function MoveOfTheDay({ moves, status }: { moves: Move[]; status: Map<string, MoveStatus> }) {
  const move = useMemo(() => {
    const list = moves.filter((m) => m.status === "published").sort((a, b) => a.id.localeCompare(b.id));
    if (!list.length) return null;
    return list[Math.floor(startOfDay(Date.now()) / DAY) % list.length];
  }, [moves]);
  if (!move) return null;
  const s = status.get(move.id);
  return (
    <section className="mt-6">
      <h3 className="mb-3 text-[17px] font-bold">Move of the day</h3>
      <Link href={`/moves/${move.id}`}>
        <Card className="flex items-center gap-4 overflow-hidden p-3">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-sun/40">
            {move.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={move.thumbnailUrl} alt="" className="size-full object-cover" />
            ) : (
              <Sparkles className="size-7" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-bold">{move.name}</div>
            <div className="mt-0.5 flex items-center gap-2 text-[13px] text-muted">
              {move.family} <Dots value={move.difficulty} />
            </div>
            <p className="mt-1 line-clamp-2 text-[13px] text-muted">{move.description}</p>
          </div>
          {s === "got_it" ? <Chip tone="success">Got it</Chip> : <ChevronRight className="size-5 shrink-0 text-muted" />}
        </Card>
      </Link>
    </section>
  );
}

/** Moves marked "Learning": a horizontal row to jump back into. */
export function StillLearning({ moves, status }: { moves: Move[]; status: Map<string, MoveStatus> }) {
  const learning = moves.filter((m) => status.get(m.id) === "learning");
  if (!learning.length) return null;
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[17px] font-bold">Still learning</h3>
        <Link href="/moves" className="text-[15px] font-semibold">All moves</Link>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5">
        {learning.map((m) => (
          <Link key={m.id} href={`/moves/${m.id}`} className="shrink-0">
            <Card className="w-[150px] p-3">
              <div className="truncate text-[15px] font-semibold">{m.name}</div>
              <div className="mt-1 flex items-center gap-2 text-[12px] text-muted">{m.family}</div>
              <div className="mt-2"><Dots value={m.difficulty} /></div>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}


/** The last few logged sessions. */
export function RecentSessions({ logs }: { logs: PracticeLog[] }) {
  const recent = logs.slice(0, 3);
  if (!recent.length) return null;
  return (
    <section className="mt-6">
      <h3 className="mb-3 text-[17px] font-bold">Recent sessions</h3>
      <Card className="divide-y divide-border">
        {recent.map((l) => (
          <Link key={l.id} href={`/programs/${l.programId}/steps/${l.stepId}`} className="flex items-center gap-3 px-4 py-3">
            <span className="text-[22px]" aria-hidden>{CONFIDENCE.find((c) => c.value === l.confidence)?.emoji ?? "🙂"}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-semibold">{l.stepName}</div>
              <div className="truncate text-[13px] text-muted">
                Session {l.logNumber} · {formatDay(l.loggedAt ?? null, { weekday: "short", month: "short", day: "numeric" })}
                {l.comment ? ` · ${l.comment}` : ""}
              </div>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted" />
          </Link>
        ))}
      </Card>
    </section>
  );
}

/** Other programs to explore, as a horizontal row of covers. */
export function ExplorePrograms({ programs, title = "Explore programs" }: { programs: Program[]; title?: string }) {
  if (!programs.length) return null;
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[17px] font-bold">{title}</h3>
        <Link href="/programs" className="text-[15px] font-semibold">See all</Link>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
        {programs.map((p) => (
          <Link key={p.id} href={`/programs/${p.id}`} className="shrink-0">
            <Card className="w-[220px] overflow-hidden">
              <div className="relative h-[96px] bg-[#9a9a98]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {programCover(p) && <img src={programCover(p)!} alt="" className="absolute inset-0 size-full object-cover" />}
            {programCover(p) && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />}
                <div className="absolute bottom-2.5 left-3 right-3 truncate text-[20px] font-bold text-white">{p.title}</div>
              </div>
              <div className="flex items-center gap-2 p-3">
                <DifficultyChip difficulty={p.difficulty} />
                <span className="text-[12px] text-muted">{p.stepCount ?? 0} steps</span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}

export const logTimesOf = (logs: PracticeLog[]) => logs.map((l) => toMillis(l.loggedAt)).filter(Boolean) as number[];
