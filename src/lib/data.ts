"use client";
import { doc, onSnapshot, orderBy, where } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/components/auth-provider";
import { useCollection } from "@/lib/hooks";
import type { MoveProgress, PracticeLog, Program, Step, StepProgress } from "@/lib/types";

export function usePublishedPrograms() {
  // Listed for everyone. Programs shared with specific dancers come through useProgramsByIds.
  return useCollection<Program>("programs", [where("published", "==", true), where("visibility", "==", "everyone")], "published");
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

/** Live programs by id (e.g. a dancer's assigned programs). Missing or unreadable ones are skipped. */
export function useProgramsByIds(ids: string[]) {
  const key = ids.join(",");
  const [state, setState] = useState<{ data: Program[]; loading: boolean }>({ data: [], loading: ids.length > 0 });
  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (!list.length) {
      setState({ data: [], loading: false });
      return;
    }
    const found = new Map<string, Program | null>();
    const emit = () => setState({
      data: list.map((id) => found.get(id)).filter((p): p is Program => !!p),
      loading: found.size < list.length,
    });
    const unsubs = list.map((id) =>
      onSnapshot(
        doc(db, "programs", id),
        (snap) => { found.set(id, snap.exists() ? ({ id: snap.id, ...snap.data() } as Program) : null); emit(); },
        () => { found.set(id, null); emit(); },
      ),
    );
    return () => unsubs.forEach((u) => u());
  }, [key]);
  return state;
}
