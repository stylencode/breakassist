"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { hasSeenTour } from "@/lib/tour";
import { useAuth } from "@/components/auth-provider";
import { LogSheet } from "@/components/log-sheet";
import { Avatar, Button, ButtonLink, Card, Chip, DifficultyChip, FocusChip, Ring, Spinner, StepRow } from "@/components/ui";
import { stepStateOf, useMoveProgress, usePracticeLogs, useProgramsByIds, usePublishedPrograms, useStepProgress, useSteps } from "@/lib/data";
import { useCollection, useDoc, toMillis } from "@/lib/hooks";
import { where } from "firebase/firestore";
import { ExplorePrograms, MoveOfTheDay, RecentSessions, StillLearning, WeekStrip } from "@/components/home-extras";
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
  const router = useRouter();
  // First visit on this device: show the app tour once. It can be replayed from Profile.
  useEffect(() => { if (!hasSeenTour()) router.replace("/tour"); }, [router]);
  const assigned = useProgramsByIds(profile?.assignedProgramIds ?? []);
  const available = usePublishedPrograms();
  const moves = useCollection<Move>("moves", [where("status", "==", "published")], "published-moves");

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
        <StartCard assigned={assigned.data} availableCount={available.data.filter((p) => !profile?.assignedProgramIds?.includes(p.id)).length} />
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

      {!loading && (
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <Stat value={thisWeek} label="sessions this week" />
          <Stat value={program.data ? `${stepsDone}/${steps.data.length}` : logs.data.length} label={program.data ? "steps done" : "sessions total"} />
          <Stat value={movesGot} label="moves learned" />
        </div>
      )}

      {!loading && <WeekStrip logTimes={logTimes} />}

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

      {!loading && (
        <>
          <MoveOfTheDay moves={moves.data} status={moveProgress.byMove} />
          <StillLearning moves={moves.data} status={moveProgress.byMove} />
          <RecentSessions logs={logs.data} />
          <ExplorePrograms
            programs={available.data.filter((p) => p.id !== programId && !profile?.assignedProgramIds?.includes(p.id))}
            title={program.data ? "More programs" : "Open programs"}
          />
          <div className="h-6" />
        </>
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

/** Shown before a dancer has a current program: what's assigned to them, or where to browse. */
function StartCard({ assigned, availableCount }: { assigned: Program[]; availableCount: number }) {
  if (assigned.length > 0) {
    return (
      <Card className="mt-5 p-5">
        <div className="text-[13px] font-bold uppercase tracking-wide">Assigned to you</div>
        <h2 className="mt-2 text-[26px] font-bold leading-tight">
          {assigned.length === 1 ? "Your coach picked a program for you" : `Your coach picked ${assigned.length} programs for you`}
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          {assigned.map((p) => (
            <Link key={p.id} href={`/programs/${p.id}`} className="flex items-center gap-3 rounded-[12px] bg-surface-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-semibold">{p.title}</div>
                <div className="text-[13px] text-muted">{p.stepCount ?? 0} steps · {p.durationNumber} {p.durationUnit}</div>
              </div>
              <DifficultyChip difficulty={p.difficulty} />
            </Link>
          ))}
        </div>
        <ButtonLink href={`/programs/${assigned[0].id}`} className="mt-5 w-full">Start {assigned.length === 1 ? assigned[0].title : "here"}</ButtonLink>
      </Card>
    );
  }
  return (
    <Card className="mt-5 p-5">
      <div className="text-[13px] font-bold uppercase tracking-wide">No program yet</div>
      <h2 className="mt-2 text-[26px] font-bold leading-tight">Nothing assigned to you yet</h2>
      <p className="mt-2 text-[15px] text-muted">
        {availableCount > 0
          ? `When your coach assigns a program, it shows up here. Meanwhile, ${availableCount === 1 ? "one program is" : `${availableCount} programs are`} open to everyone. You can start one on your own.`
          : "When your coach assigns a program, it shows up here."}
      </p>
      {availableCount > 0 && <ButtonLink href="/programs" variant="secondary" className="mt-5 w-full">Browse open programs</ButtonLink>}
    </Card>
  );
}
