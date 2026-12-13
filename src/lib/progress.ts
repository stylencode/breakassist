import type { MoveStatus, Step } from "./types";

/** Whether a step is done, given its unlock rule. */
export function isStepComplete(
  step: Pick<Step, "unlockRule" | "practiceCountRequired" | "moveIds">,
  practiceCount: number,
  moveStatuses: Record<string, MoveStatus | undefined>,
): boolean {
  const sessionsDone = practiceCount >= Math.max(1, step.practiceCountRequired || 1);
  const moveIds = step.moveIds ?? [];
  const movesDone = moveIds.length > 0 && moveIds.every((id) => moveStatuses[id] === "got_it");
  switch (step.unlockRule ?? "sessions") {
    case "moves":
      // A step without moves can only be completed by sessions.
      return moveIds.length === 0 ? sessionsDone : movesDone;
    case "both":
      return sessionsDone && (moveIds.length === 0 || movesDone);
    default:
      return sessionsDone;
  }
}

export interface UnlockTarget {
  programId: string;
  stepId: string;
}

/**
 * Which step completing `step` unlocks. An explicit target wins; it may only point
 * into another program when the step is marked crossProgramUnlock. Otherwise the
 * next step by order in the same program.
 */
export function resolveUnlockTarget(
  step: Pick<Step, "id" | "programId" | "order" | "unlocksProgramId" | "unlocksStepId" | "crossProgramUnlock">,
  programSteps: Pick<Step, "id" | "order">[],
): UnlockTarget | null {
  if (step.unlocksStepId) {
    const targetProgram = step.unlocksProgramId || step.programId;
    if (targetProgram === step.programId) {
      return { programId: step.programId, stepId: step.unlocksStepId };
    }
    if (step.crossProgramUnlock) {
      return { programId: targetProgram, stepId: step.unlocksStepId };
    }
    // Cross-program target without the flag: ignore it and fall back.
  }
  const next = [...programSteps]
    .filter((s) => s.id !== step.id && s.order > step.order)
    .sort((a, b) => a.order - b.order)[0];
  return next ? { programId: step.programId, stepId: next.id } : null;
}

const DAY = 24 * 60 * 60 * 1000;
const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** Consecutive days with at least one log, ending today or yesterday. */
export function computeStreak(logTimes: number[], now = Date.now()): number {
  const days = new Set(logTimes.map(dayKey));
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor -= DAY; // streak survives until the end of today
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor -= DAY;
  }
  return streak;
}

/** Logs since Monday 00:00 local time. */
export function countThisWeek(logTimes: number[], now = Date.now()): number {
  const d = new Date(now);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return logTimes.filter((t) => t >= monday.getTime()).length;
}
