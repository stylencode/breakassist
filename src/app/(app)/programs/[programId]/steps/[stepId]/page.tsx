"use client";
import { documentId, where } from "firebase/firestore";
import { Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LogSheet } from "@/components/log-sheet";
import { Hero } from "@/components/media";
import { BackButton, Button, Card, Chip, DifficultyChip, Empty, FocusChip, Ring, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useMoveProgress, usePracticeLogs, useStepProgress, useSteps } from "@/lib/data";
import { formatDay, useCollection, useDoc } from "@/lib/hooks";
import { CONFIDENCE, MOVE_STATUS_LABEL, UNLOCK_RULE_LABEL, type Move, type Program } from "@/lib/types";

export default function StepPage() {
  const { programId, stepId } = useParams<{ programId: string; stepId: string }>();
  const program = useDoc<Program>(`programs/${programId}`);
  const steps = useSteps(programId);
  const progress = useStepProgress();
  const logs = usePracticeLogs();
  const moveProgress = useMoveProgress();
  const step = steps.data.find((s) => s.id === stepId);
  const moveIds = step?.moveIds?.slice(0, 30) ?? [];
  const moves = useCollection<Move>(moveIds.length ? "moves" : null, [where(documentId(), "in", moveIds.length ? moveIds : ["-"])], moveIds.join());
  const [logOpen, setLogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  if (program.loading || steps.loading || progress.loading) return <Spinner className="min-h-dvh items-center" />;
  if (!program.data || !step) return <div className="p-5"><BackButton /><Empty title="Step not found" /></div>;

  const p = progress.byStep.get(step.id);
  const stepLogs = logs.data.filter((l) => l.stepId === step.id);
  const orderedMoves = moveIds.map((id) => moves.data.find((m) => m.id === id)).filter(Boolean) as Move[];
  const hero = orderedMoves.find((m) => m.thumbnailUrl);
  const heroClip = orderedMoves.find((m) => m.clipUrl);
  const status = !p ? "Locked" : p.status === "completed" ? "Completed" : p.status === "in_progress" ? "In progress" : "Not started";

  async function reset() {
    if (!confirm("Delete this step's practice logs and start the count again?")) return;
    setResetting(true);
    try {
      await api("/api/practice/reset", { stepId: step!.id });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="pb-28">
      <Hero image={hero?.thumbnailUrl} clipUrl={heroClip?.clipUrl} caption={hero ? `${hero.name}${hero.thumbnailCredit ? ` · ${hero.thumbnailCredit}` : ""}` : undefined}>
        <div className="absolute left-5 top-4"><BackButton href={`/programs/${programId}`} /></div>
      </Hero>
      <div className="px-5 pt-5">
        <div className="text-[12px] font-bold uppercase tracking-wide">Step {step.order} · Week {step.week}</div>
        <div className="mt-2 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] font-bold leading-tight">{step.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <FocusChip focus={step.focus} />
              <DifficultyChip difficulty={step.difficulty} />
              <Chip tone={p?.status === "completed" ? "success" : "neutral"}>{status}</Chip>
            </div>
          </div>
          <Ring value={p?.practiceCount ?? 0} max={step.practiceCountRequired} size={84} />
        </div>

        {step.description && (
          <Card className="mt-5 px-4 py-3">
            <div className="text-[12px] font-bold uppercase tracking-wide text-muted">Practice plan</div>
            <div className="mt-1 text-[16px]">{step.description}</div>
          </Card>
        )}
        {step.unlockRule !== "sessions" && (
          <p className="mt-2 text-[13px] text-muted">Completes when: {UNLOCK_RULE_LABEL[step.unlockRule]}. Mark moves as &quot;Got it&quot; on each move&apos;s page.</p>
        )}

        {orderedMoves.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 text-[17px] font-bold">Moves in this step</h2>
            <div className="flex flex-col gap-2.5">
              {orderedMoves.map((m) => {
                const ms = moveProgress.byMove.get(m.id) ?? "not_started";
                return (
                  <Link key={m.id} href={`/moves/${m.id}?from=step`}>
                    <Card className="flex items-center gap-4 p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.thumbnailUrl ? <img src={m.thumbnailUrl} alt="" className="size-[52px] rounded-[10px] object-cover" /> : <div className="size-[52px] rounded-[10px] bg-surface-2" />}
                      <div className="flex-1">
                        <div className="text-[16px] font-semibold">{m.name}</div>
                        <div className="text-[13px] text-muted">Tap to watch</div>
                      </div>
                      {ms !== "not_started" && <Chip tone={ms === "got_it" ? "success" : "fire"}>{MOVE_STATUS_LABEL[ms]}</Chip>}
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[17px] font-bold">Practice log</h2>
            {stepLogs.length > 0 && (
              <button onClick={reset} disabled={resetting} className="text-[15px] font-semibold text-danger">Reset</button>
            )}
          </div>
          {stepLogs.length === 0 ? (
            <p className="text-[15px] text-muted">{p ? "No sessions yet. Log your first one below." : "Finish the previous step to unlock this one."}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {stepLogs.map((l) => (
                <Card key={l.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-[16px] font-bold text-muted">#{l.logNumber}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px]">{l.comment || "—"}</span>
                  <span className="shrink-0 text-[13px] text-muted">{CONFIDENCE[l.confidence]?.label} · {formatDay(l.loggedAt)}</span>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-bg px-5 pb-5 pt-6">
        <div className="mx-auto max-w-[520px]">
          {p ? (
            <Button size="lg" className="w-full" onClick={() => setLogOpen(true)}><Plus className="size-5" /> Log session</Button>
          ) : (
            <Button size="lg" className="w-full" disabled><Lock className="size-5" /> Locked</Button>
          )}
        </div>
      </div>
      {logOpen && <LogSheet program={program.data} step={step} sessionNumber={(p?.logCounter ?? 0) + 1} onClose={() => setLogOpen(false)} />}
    </div>
  );
}
