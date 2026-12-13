"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, Chip, cx, DifficultyChip, Empty, ProgressBar, Spinner } from "@/components/ui";
import { useAuth } from "@/components/auth-provider";
import { useProgramsByIds, usePublishedPrograms, useStepProgress } from "@/lib/data";
import type { Difficulty, Program } from "@/lib/types";
import { programCover } from "@/lib/program-cover";

const FILTERS: { label: string; match: (d: Difficulty) => boolean }[] = [
  { label: "All", match: () => true },
  { label: "Beginner", match: (d) => d === "easy" },
  { label: "Intermediate", match: (d) => d === "medium" },
  { label: "Advanced", match: (d) => d === "hard" || d === "very_hard" },
];

export default function ProgramsPage() {
  const { profile } = useAuth();
  const programs = usePublishedPrograms();
  const assignedIds = profile?.assignedProgramIds ?? [];
  const assigned = useProgramsByIds(assignedIds);
  const progress = useStepProgress();
  const [filter, setFilter] = useState(0);
  const match = (p: Program) => FILTERS[filter].match(p.difficulty);
  const byTitle = (a: Program, b: Program) => a.title.localeCompare(b.title);
  const mine = assigned.data.filter(match);
  const mineIds = new Set(assigned.data.map((p) => p.id));
  const rest = programs.data.filter((p) => !mineIds.has(p.id)).filter(match).sort(byTitle);
  const loading = programs.loading || assigned.loading;

  const card = (p: Program) => {
    const done = progress.data.filter((x) => x.programId === p.id && x.status === "completed").length;
    const started = progress.data.some((x) => x.programId === p.id);
    return (
      <Link key={p.id} href={`/programs/${p.id}`}>
        <Card className="overflow-hidden">
          <div className="relative h-[150px] bg-[#9a9a98]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {programCover(p) && <img src={programCover(p)!} alt="" className="absolute inset-0 size-full object-cover" />}
            {programCover(p) && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />}
            <div className="absolute bottom-4 left-5 text-[32px] font-bold text-white">{p.title}</div>
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-2">
              <DifficultyChip difficulty={p.difficulty} />
              <Chip>{p.durationNumber} {p.durationUnit}</Chip>
              <Chip>{p.stepCount ?? 0} steps</Chip>
            </div>
            {started && (
              <div className="mt-3 flex items-center gap-3">
                <ProgressBar value={p.stepCount ? done / p.stepCount : 0} />
                <span className="text-[14px] font-semibold">{p.stepCount ? Math.round((done / p.stepCount) * 100) : 0}%</span>
              </div>
            )}
            {!started && p.goal && <p className="mt-3 line-clamp-2 text-[14px] text-muted">{p.goal}</p>}
          </div>
        </Card>
      </Link>
    );
  };

  return (
    <div className="px-5 pt-8">
      <h1 className="text-[34px] font-bold">Programs</h1>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((f, i) => (
          <button key={f.label} onClick={() => setFilter(i)} className={cx("h-8 shrink-0 rounded-full px-3.5 text-[14px] font-medium", i === filter ? "bg-sun text-info" : "bg-surface-2 text-muted")}>
            {f.label}
          </button>
        ))}
      </div>
      {loading ? (
        <Spinner />
      ) : mine.length === 0 && rest.length === 0 ? (
        <div className="mt-4"><Empty title="No programs yet">Your coach or an admin will publish programs here.</Empty></div>
      ) : (
        <>
          <h2 className="mt-6 text-[20px] font-bold">My assigned programs</h2>
          {mine.length > 0 ? (
            <div className="mt-3 flex flex-col gap-4">{mine.map(card)}</div>
          ) : (
            <p className="mt-2 rounded-[12px] bg-surface-2 px-4 py-3 text-[14px] text-muted">Nothing assigned yet. Programs your coach picks for you will show up here.</p>
          )}
          {rest.length > 0 && (
            <>
              <h2 className="mt-8 text-[20px] font-bold">All available programs</h2>
              <p className="mt-1 text-[14px] text-muted">Open to everyone. Start one on your own anytime.</p>
              <div className="mt-3 flex flex-col gap-4">{rest.map(card)}</div>
            </>
          )}
        </>
      )}
    </div>
  );
}
