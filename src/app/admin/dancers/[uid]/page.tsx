"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { PageHeader, StatCard } from "@/components/admin-ui";
import { AssignProgram } from "@/components/assign-program";
import { Card, Chip, Empty, Spinner, StepRow } from "@/components/ui";
import { stepStateOf, usePracticeLogs, useStepProgress, useSteps } from "@/lib/data";
import { formatDay, toMillis, useDoc } from "@/lib/hooks";
import { computeStreak } from "@/lib/progress";
import { CONFIDENCE, type Program, type UserProfile } from "@/lib/types";

export default function DancerProgress() {
  const { uid } = useParams<{ uid: string }>();
  const dancer = useDoc<UserProfile & { id: string }>(`users/${uid}`);
  const programId = dancer.data?.currentProgramId ?? null;
  const program = useDoc<Program>(programId ? `programs/${programId}` : null);
  const steps = useSteps(programId);
  const progress = useStepProgress(uid);
  const logs = usePracticeLogs(uid);

  const streak = useMemo(() => computeStreak(logs.data.map((l) => toMillis(l.loggedAt))), [logs.data]);
  const avgConfidence = logs.data.length ? Math.round(logs.data.reduce((n, l) => n + l.confidence, 0) / logs.data.length) : null;

  if (dancer.loading) return <Spinner />;
  if (!dancer.data) return <Empty title="Dancer not found">They may have left your crew.</Empty>;
  const d = dancer.data;
  const done = steps.data.filter((s) => progress.byStep.get(s.id)?.status === "completed").length;
  const tone = (c: number) => (c >= 3 ? "success" : c === 2 ? "sun" : "fire") as "success" | "sun" | "fire";

  return (
    <>
      <PageHeader
        title={d.nickname}
        subtitle={<>{d.role === "dancer" ? "Dancer" : d.role} · {program.data?.title ?? "No program yet"}{d.coachName ? ` · coached by ${d.coachName}` : ""}</>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard value={`🔥 ${streak}`} label="day streak" />
        <StatCard value={logs.data.length} label="sessions logged" />
        <StatCard value={`${done}/${steps.data.length}`} label="steps complete" />
        <StatCard value={avgConfidence === null ? "—" : CONFIDENCE[avgConfidence].label} label="avg confidence" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <div className="mb-3 font-semibold">Curriculum progress</div>
          {!program.data ? (
            <Empty title="No program yet">Assign one below.</Empty>
          ) : (
            <div className="flex flex-col gap-2">
              {steps.data.map((s) => {
                const p = progress.byStep.get(s.id);
                const state = stepStateOf(s, p, d.currentStepId);
                const sub = state === "completed"
                  ? `Completed ${formatDay(p?.completedAt)} · ${p?.practiceCount} sessions`
                  : state === "locked" ? "Locked" : `${p?.practiceCount ?? 0}/${s.practiceCountRequired} sessions${p?.lastLoggedAt ? ` · last ${formatDay(p.lastLoggedAt)}` : ""}`;
                return <StepRow key={s.id} compact order={s.order} title={s.name} subtitle={sub} state={state} />;
              })}
            </div>
          )}
          <div className="mt-5 text-[13px] font-medium text-muted">{program.data ? "Switch program" : "Assign program"}</div>
          <div className="mt-2"><AssignProgram dancerId={uid} currentProgramId={programId} /></div>
        </Card>
        <Card className="h-fit p-5">
          <div className="mb-3 font-semibold">Recent practice logs</div>
          {logs.data.length === 0 ? (
            <p className="text-[14px] text-muted">No sessions logged yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {logs.data.slice(0, 15).map((l) => (
                <div key={l.id} className="flex items-center gap-3 rounded-[10px] bg-surface-2 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold">{l.comment || `Session #${l.logNumber}`}</div>
                    <div className="text-[12px] text-muted">{l.stepName} · {formatDay(l.loggedAt)}</div>
                  </div>
                  <Chip tone={tone(l.confidence)} className="h-6 text-[11px]">{CONFIDENCE[l.confidence]?.label}</Chip>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <p className="mt-6 text-[13px] text-muted"><Link href="/admin/dancers" className="underline">Back to dancers</Link></p>
    </>
  );
}
