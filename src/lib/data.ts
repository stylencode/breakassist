"use client";
import { orderBy, where } from "firebase/firestore";
import { useMemo } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCollection } from "@/lib/hooks";
import type { MoveProgress, PracticeLog, Program, Step, StepProgress } from "@/lib/types";

/**
 * Published programs this user may see: the ones open to everyone, plus the ones shared with them.
 * Two queries, because Firestore rules only allow queries that can't return a hidden program.
 */
export function usePublishedPrograms() {
  const { user } = useAuth();
  const uid = user?.uid;
  const open = useCollection<Program>(uid ? "programs" : null, [where("published", "==", true), where("visibility", "==", "everyone")], "published-everyone");
  const shared = useCollection<Program>(
    uid ? "programs" : null,
    [where("published", "==", true), where("visibleTo", "array-contains", uid ?? "-")],
    `published-shared-${uid}`,
  );
  return useMemo(() => {
    const m = new Map<string, Program>();
    [...open.data, ...shared.data].forEach((p) => m.set(p.id, p));
    // Assigned = shared with this user by name (assigning a program adds the dancer to visibleTo).
    const assignedIds = new Set(shared.data.map((p) => p.id));
    return { data: [...m.values()], assignedIds, loading: open.loading || shared.loading, error: open.error ?? shared.error };
  }, [open, shared]);
}

export function useSteps(programId: string | null | undefined) {
  const live = useCollection<Step>(programId ? `programs/${programId}/steps` : null, [], programId ?? "");
  const data = useMemo(
    () => [...live.data].map((s) => ({ ...s, programId: programId! })).sort((a, b) => a.order - b.order),
    [live.data, programId],
  );
  return { ...live, data };
}

/** All step progress for a user (small: one doc per unlocked step). */
export function useStepProgress(uid?: string | null) {
  const { user } = useAuth();
  const id = uid ?? user?.uid;
  const live = useCollection<StepProgress>(id ? `users/${id}/stepProgress` : null, [], id ?? "");
  const byStep = useMemo(() => new Map(live.data.map((p) => [p.id, p])), [live.data]);
  return { ...live, byStep };
}

export function usePracticeLogs(uid?: string | null) {
  const { user } = useAuth();
  const id = uid ?? user?.uid;
  return useCollection<PracticeLog>(id ? `users/${id}/practiceLogs` : null, [orderBy("loggedAt", "desc")], id ?? "");
}

export function useMoveProgress(uid?: string | null) {
  const { user } = useAuth();
  const id = uid ?? user?.uid;
  const live = useCollection<MoveProgress>(id ? `users/${id}/moveProgress` : null, [], id ?? "");
  const byMove = useMemo(() => new Map(live.data.map((p) => [p.id, p.status])), [live.data]);
  return { ...live, byMove };
}

export function stepStateOf(step: Step, progress: StepProgress | undefined, currentStepId?: string | null) {
  if (!progress) return "locked" as const;
  if (progress.status === "completed") return "completed" as const;
  return step.id === currentStepId ? ("current" as const) : ("open" as const);
}
