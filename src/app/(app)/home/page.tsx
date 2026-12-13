"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { LogSheet } from "@/components/log-sheet";
import { Avatar, Button, ButtonLink, Card, Chip, DifficultyChip, FocusChip, Ring, Spinner, StepRow } from "@/components/ui";
import { stepStateOf, useMoveProgress, usePracticeLogs, useStepProgress, useSteps } from "@/lib/data";
import { useDoc, toMillis } from "@/lib/hooks";
import { computeStreak, countThisWeek } from "@/lib/progress";
import { FOCUS_LABEL, type Move, type Program } from "@/lib/types";

export default function HomePage() {
  const { profile } = useAuth();
  const programId = profile?.currentProgramId ?? null;
  const program = useDoc<Program>(programId ? `programs/${programId}` : null);
  const steps = useSteps(programId);
  const progress = useStepProgress();
  const logs = usePracticeLogs();
  const moveProgress = useMoveProgress();
  const [logOpen, setLogOpen] = useState(false);

  const current = steps.data.find((s) => s.id === profile?.currentStepId) ?? steps.data.find((s) => progress.byStep.get(s.id)?.status !== "completed");
  const currentProgress = current ? progress.byStep.get(current.id) : undefined;
  const firstMove = useDoc<Move>(current?.moveIds?.[0] ? `moves/${current.moveIds[0]}` : null);

  const logTimes = useMemo(() => logs.data.map((l) => toMillis(l.loggedAt)).filter(Boolean), [logs.data]);
  const streak = computeStreak(logTimes);
  const thisWeek = countThisWeek(logTimes);
  const stepsDone = steps.data.filter((s) => progress.byStep.get(s.id)?.status === "completed").length;
  const movesGot = [...moveProgress.byMove.values()].filter((s) => s === "got_it").length;

  const today = new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const loading = program.loading || steps.loading || progress.loading;

  return (
    <div className="px-5 pt-6">
      <header className="flex items-center gap-3">
        <Link href="/profile">
          <Avatar name={profile?.nickname} url={profile?.avatarUrl} size={44} />
        </Link>
        <div className="flex-1">
          <div className="text-[13px] text-muted">{today}</div>
          <div className="text-[20px] font-bold">Yo, {profile?.nickname} 👋</div>
        </div>
        <Chip tone="fire" className="h-8 text-[15px]">🔥 {streak}</Chip>
      </header>

      {loading ? (
        <Spinner />
      ) : !program.data || !current ? (
        <Card className="mt-5 p-5">
          <div className="text-[13px] font-bold uppercase tracking-wide">Start here</div>
          <h2 className="mt-2 text-[26px] font-bold leading-tight">Pick your first program</h2>
          <p className="mt-2 text-[15px] text-muted">
            Programs walk you through breaking one step at a time. Log each practice session and the next step unlocks when you&apos;re ready.
          </p>
          <ButtonLink href="/programs" className="mt-5 w-full">I am ready to start</ButtonLink>
        </Card>
      ) : (
        <Card className="mt-5 p-5">
          {firstMove.data?.thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={firstMove.data.thumbnailUrl} alt="" className="mb-4 h-[168px] w-full rounded-xl bg-surface-2 object-cover" />
          )}
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold uppercase tracking-wide">Continue · {program.data.title}</div>
            {current.week ? <Chip>Week {current.week}</Chip> : null}
          </div>
          <div className="mt-3 flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <Link href={`/programs/${program.data.id}/steps/${current.id}`}>
                <h2 className="text-[26px] font-bold leading-tight">{current.name}</h2>
              </Link>
              <div className="mt-2 flex flex-wrap gap-2">
                <FocusChip focus={current.focus} />
                <DifficultyChip difficulty={current.difficulty} />
              </div>
            </div>
            <Ring value={currentProgress?.practiceCount ?? 0} max={current.practiceCountRequired} />
          </div>
          <Button size="lg" className="mt-5 w-full" onClick={() => setLogOpen(true)}>Log a session</Button>
        </Card>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <Stat value={thisWeek} label="this week" />
        <Stat value={`${stepsDone}/${steps.data.length}`} label="steps done" />
        <Stat value={movesGot} label="moves learned" />
      </div>

      {program.data && steps.data.length > 0 && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[17px] font-bold">Your path</h3>
            <Link href={`/programs/${program.data.id}`} className="text-[15px] font-semibold">See all</Link>
          </div>
          <div className="flex flex-col gap-2.5">
            {steps.data.map((s) => {
              const p = progress.byStep.get(s.id);
              const state = stepStateOf(s, p, current?.id);
              return (
                <StepRow
                  key={s.id}
                  order={s.order}
                  title={s.name}
                  subtitle={`Week ${s.week} · ${FOCUS_LABEL[s.focus] ?? s.focus} · ${state === "locked" ? "locked" : `${p?.practiceCount ?? 0}/${s.practiceCountRequired} sessions`}`}
                  state={state}
                  href={`/programs/${program.data!.id}/steps/${s.id}`}
                />
              );
            })}
          </div>
        </section>
      )}

      {logOpen && current && program.data && (
        <LogSheet program={program.data} step={current} sessionNumber={(currentProgress?.logCounter ?? 0) + 1} onClose={() => setLogOpen(false)} />
      )}
    </div>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <Card className="px-4 py-3">
      <div className="text-[24px] font-bold leading-tight">{value}</div>
      <div className="text-[13px] text-muted">{label}</div>
    </Card>
  );
}
