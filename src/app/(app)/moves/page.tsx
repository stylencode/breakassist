"use client";
import { Check, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Card, Chip, cx, Dots, Spinner } from "@/components/ui";
import { useMoveProgress } from "@/lib/data";
import { useCollection } from "@/lib/hooks";
import { isStaff, MOVE_FAMILIES, type Move } from "@/lib/types";
import { mediaKind } from "@/lib/youtube";


export default function MovesPage() {
  const { role } = useAuth();
  const allMoves = useCollection<Move>("moves", [], "all");
  // Dancers only see published moves in the library; staff see drafts too.
  const visible = useMemo(() => (isStaff(role) ? allMoves.data : allMoves.data.filter((m) => m.status === "published")), [allMoves.data, role]);
  const moves = { ...allMoves, data: visible };
  const progress = useMoveProgress();
  const [family, setFamily] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    moves.data.forEach((m) => c.set(m.family, (c.get(m.family) ?? 0) + 1));
    return c;
  }, [moves.data]);
  const families = [...MOVE_FAMILIES.filter((f) => counts.has(f)), ...[...counts.keys()].filter((f) => !(MOVE_FAMILIES as readonly string[]).includes(f))];
  const order = (f: string) => { const i = families.indexOf(f); return i < 0 ? 99 : i; };
  const list = moves.data
    .filter((m) => !family || m.family === family)
    .filter((m) => !q || `${m.name} ${m.otherNames?.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order(a.family) - order(b.family) || a.difficulty - b.difficulty || a.name.localeCompare(b.name));

  return (
    <div className="px-5 pt-8">
      <h1 className="text-[34px] font-bold">Moves</h1>
      <div className="relative mt-4">
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${moves.data.length} moves`}
          className="h-[46px] w-full rounded-[12px] border border-border bg-surface pl-11 pr-4 text-[16px] outline-none focus:border-text"
        />
      </div>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        <FamilyChip active={!family} onClick={() => setFamily(null)}>All {moves.data.length}</FamilyChip>
        {families.map((f) => (
          <FamilyChip key={f} active={family === f} onClick={() => setFamily(f)}>{f} {counts.get(f)}</FamilyChip>
        ))}
      </div>
      {moves.loading ? (
        <Spinner />
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {list.map((m) => {
            const status = progress.byMove.get(m.id);
            const kind = mediaKind(m.thumbnailUrl);
            return (
              <Link key={m.id} href={`/moves/${m.id}`}>
                <Card className="h-full p-2.5">
                  <div className="relative h-[110px] overflow-hidden rounded-[10px] bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.thumbnailUrl && <img src={m.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />}
                    {kind && <span className="absolute left-2 top-2 rounded-md bg-accent/85 px-1.5 py-0.5 text-[10px] font-bold text-white">{kind}</span>}
                    {status === "learning" && <Chip tone="fire" className="absolute bottom-2 left-2">Learning</Chip>}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                    <span className="truncate text-[16px] font-semibold">{m.name}</span>
                    {status === "got_it" && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-success text-success"><Check className="size-3" strokeWidth={3} /></span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between px-1 pb-1">
                    <span className="text-[13px] text-muted">{m.family}</span>
                    <Dots value={m.difficulty} />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FamilyChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cx("h-9 shrink-0 rounded-full border px-3.5 text-[14px] font-semibold", active ? "border-accent bg-accent text-on-accent" : "border-border bg-surface text-text")}>
      {children}
    </button>
  );
}
