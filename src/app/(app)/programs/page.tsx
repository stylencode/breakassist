"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, Chip, cx, DifficultyChip, Empty, ProgressBar, Spinner } from "@/components/ui";
import { usePublishedPrograms, useStepProgress } from "@/lib/data";
import type { Difficulty } from "@/lib/types";

const FILTERS: { label: string; match: (d: Difficulty) => boolean }[] = [
  { label: "All", match: () => true },
  { label: "Beginner", match: (d) => d === "easy" },
  { label: "Intermediate", match: (d) => d === "medium" },
  { label: "Advanced", match: (d) => d === "hard" || d === "very_hard" },
];

export default function ProgramsPage() {
  const programs = usePublishedPrograms();
  const progress = useStepProgress();
  const [filter, setFilter] = useState(0);
  const list = programs.data.filter((p) => FILTERS[filter].match(p.difficulty)).sort((a, b) => a.title.localeCompare(b.title));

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
      <div className="mt-4 flex flex-col gap-4">
        {programs.loading ? (
          <Spinner />
        ) : list.length === 0 ? (
          <Empty title="No programs yet">Your coach or an admin will publish programs here.</Empty>
        ) : (
          list.map((p) => {
            const done = progress.data.filter((x) => x.programId === p.id && x.status === "completed").length;
            const started = progress.data.some((x) => x.programId === p.id);
            return (
              <Link key={p.id} href={`/programs/${p.id}`}>
                <Card className="overflow-hidden">
                  <div className="relative h-[150px] bg-[#9a9a98]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.coverUrl && <img src={p.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />}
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
          })
        )}
      </div>
    </div>
  );
}
