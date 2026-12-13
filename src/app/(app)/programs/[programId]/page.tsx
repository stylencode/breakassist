"use client";
import { LockOpen } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { BackButton, Button, Card, Chip, DifficultyChip, Empty, ErrorText, ProgressBar, Spinner, StepRow } from "@/components/ui";
import { api } from "@/lib/api";
import { stepStateOf, useStepProgress, useSteps } from "@/lib/data";
import { formatDay, useDoc } from "@/lib/hooks";
import { FOCUS_LABEL, type Program } from "@/lib/types";
import { programCover } from "@/lib/program-cover";

export default function ProgramPage() {
  const { programId } = useParams<{ programId: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const program = useDoc<Program>(`programs/${programId}`);
  const steps = useSteps(programId);
  const progress = useStepProgress();
  const [busy, setBusy] = useState<"start" | "reset" | null>(null);
  const [error, setError] = useState("");

  if (program.loading || steps.loading) return <Spinner className="min-h-dvh items-center" />;
  if (!program.data) return <div className="p-5"><BackButton href="/programs" /><Empty title="Program not found" /></div>;
  const p = program.data;

  const mine = progress.data.filter((x) => x.programId === p.id);
  const started = mine.length > 0;
  const done = mine.filter((x) => x.status === "completed").length;
  const isCurrent = profile?.currentProgramId === p.id;
  const currentStepId = isCurrent ? profile?.currentStepId : steps.data.find((s) => progress.byStep.get(s.id) && progress.byStep.get(s.id)!.status !== "completed")?.id;
  const crossTarget = [...steps.data].reverse().find((s) => s.crossProgramUnlock && s.unlocksProgramId && s.unlocksProgramId !== p.id);

  async function start() {
    setBusy("start");
    setError("");
    try {
      const res = await api<{ programId: string; stepId: string }>("/api/programs/start", { programId: p.id });
      router.push(`/programs/${res.programId}/steps/${res.stepId}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }
  async function reset() {
    if (!confirm(`Reset ${p.title}? This deletes your progress and practice logs for it.`)) return;
    setBusy("reset");
    try {
      await api("/api/programs/reset", { programId: p.id });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="pb-10">
      <div className="relative h-[260px] bg-[#9a9a98]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {programCover(p) && <img src={programCover(p)!} alt="" className="absolute inset-0 size-full object-cover" />}
            {programCover(p) && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />}
        <div className="absolute left-5 top-4"><BackButton href="/programs" /></div>
        <div className="absolute bottom-5 left-5 right-5">
          <h1 className="text-[40px] font-bold leading-none text-white">{p.title}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <DifficultyChip difficulty={p.difficulty} />
            <Chip tone="outline">{p.durationNumber} {p.durationUnit}</Chip>
            {p.ownerName && <Chip tone="outline">Coach {p.ownerName}</Chip>}
          </div>
        </div>
      </div>
      <div className="px-5 pt-5">
        {(p.description || p.goal) && <p className="text-[16px] text-muted">{p.description || p.goal}</p>}

        {started ? (
          <Card className="mt-4 px-4 py-3">
            <div className="flex justify-between text-[15px]">
              <span className="font-semibold">Your progress</span>
              <span className="text-muted">{done} of {steps.data.length} steps</span>
            </div>
            <ProgressBar className="mt-2" value={steps.data.length ? done / steps.data.length : 0} />
          </Card>
        ) : (
          <>
            <Button size="lg" className="mt-5 w-full" onClick={start} loading={busy === "start"} disabled={!steps.data.length}>Start program</Button>
            <ErrorText>{error}</ErrorText>
          </>
        )}
        {started && !isCurrent && (
          <Button variant="secondary" className="mt-3 w-full" onClick={start} loading={busy === "start"}>Make this my current program</Button>
        )}

        <h2 className="mb-3 mt-6 text-[17px] font-bold">Curriculum</h2>
        {steps.data.length === 0 ? (
          <Empty title="No steps yet" />
        ) : (
          <div className="flex flex-col gap-2.5">
            {steps.data.map((s, i) => {
              const sp = progress.byStep.get(s.id);
              const state = stepStateOf(s, sp, currentStepId);
              const sub =
                state === "completed"
                  ? `completed ${formatDay(sp?.completedAt)}`
                  : state === "locked"
                    ? i > 0 ? `unlocks after step ${steps.data[i - 1].order}` : "start the program to unlock"
                    : `${sp?.practiceCount ?? 0}/${s.practiceCountRequired} sessions`;
              return (
                <StepRow key={s.id} order={s.order} title={s.name} subtitle={`Week ${s.week} · ${FOCUS_LABEL[s.focus] ?? s.focus} · ${sub}`} state={state} href={`/programs/${p.id}/steps/${s.id}`} />
              );
            })}
          </div>
        )}
        {crossTarget && (
          <div className="mt-3 flex items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border px-4 py-4 text-[15px] text-muted">
            <LockOpen className="size-5" /> Finishing &quot;{crossTarget.name}&quot; unlocks a step in another program
          </div>
        )}
        {started && (
          <button onClick={reset} disabled={busy === "reset"} className="mt-8 w-full text-center text-[14px] text-muted underline">Reset this program</button>
        )}
      </div>
    </div>
  );
}
