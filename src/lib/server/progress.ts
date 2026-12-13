import "server-only";
import { FieldValue, type DocumentReference, type Firestore, type Transaction } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { isStepComplete, resolveUnlockTarget, type UnlockTarget } from "@/lib/progress";
import type { MoveStatus, Step, StepProgress } from "@/lib/types";
import { HttpError } from "./auth";

const userRef = (db: Firestore, uid: string) => db.doc(`users/${uid}`);
const progressRef = (db: Firestore, uid: string, stepId: string) => db.doc(`users/${uid}/stepProgress/${stepId}`);

async function loadSteps(tx: Transaction, db: Firestore, programId: string): Promise<Step[]> {
  const snap = await tx.get(db.collection(`programs/${programId}/steps`));
  return snap.docs.map((d) => ({ id: d.id, programId, ...(d.data() as Omit<Step, "id" | "programId">) }));
}

export interface StepOutcome {
  completed: boolean;
  unlocked: (UnlockTarget & { name: string }) | null;
}

/**
 * Reads everything needed to decide whether a step completes now and what it unlocks.
 * Returns a function that applies the writes (Firestore transactions read before write).
 */
async function planCompletion(
  tx: Transaction,
  db: Firestore,
  uid: string,
  step: Step,
  programSteps: Step[],
  practiceCount: number,
  moveOverride?: { moveId: string; status: MoveStatus },
) {
  const statuses: Record<string, MoveStatus | undefined> = {};
  if (step.unlockRule && step.unlockRule !== "sessions" && step.moveIds?.length) {
    const refs = step.moveIds.map((id) => db.doc(`users/${uid}/moveProgress/${id}`));
    const snaps = await tx.getAll(...refs);
    snaps.forEach((s, i) => (statuses[step.moveIds[i]] = s.exists ? (s.get("status") as MoveStatus) : undefined));
  }
  if (moveOverride) statuses[moveOverride.moveId] = moveOverride.status;
  const done = isStepComplete(step, practiceCount, statuses);
  if (!done) return { done, apply: (_: Transaction) => ({ completed: false, unlocked: null }) as StepOutcome };

  const target = resolveUnlockTarget(step, programSteps);
  let targetRef: DocumentReference | null = null;
  let targetExists = false;
  let targetName = "";
  if (target) {
    const stepSnap = await tx.get(db.doc(`programs/${target.programId}/steps/${target.stepId}`));
    if (stepSnap.exists) {
      targetName = stepSnap.get("name") ?? "";
      targetRef = progressRef(db, uid, target.stepId);
      targetExists = (await tx.get(targetRef)).exists;
    }
  }
  return {
    done,
    apply: (t: Transaction): StepOutcome => {
      const now = FieldValue.serverTimestamp();
      t.set(progressRef(db, uid, step.id), { status: "completed", completedAt: now, updatedAt: now }, { merge: true });
      if (target && targetRef) {
        if (!targetExists) {
          t.set(targetRef, {
            programId: target.programId,
            stepId: target.stepId,
            status: "not_started",
            practiceCount: 0,
            logCounter: 0,
            startedAt: now,
            updatedAt: now,
          });
        }
        t.set(userRef(db, uid), { currentProgramId: target.programId, currentStepId: target.stepId, updatedAt: now }, { merge: true });
        return { completed: true, unlocked: { ...target, name: targetName } };
      }
      return { completed: true, unlocked: null };
    },
  };
}

export async function startProgram(uid: string, programId: string) {
  const db = adminDb();
  return db.runTransaction(async (tx) => {
    const program = await tx.get(db.doc(`programs/${programId}`));
    if (!program.exists) throw new HttpError(404, "Program not found.");
    const steps = (await loadSteps(tx, db, programId)).sort((a, b) => a.order - b.order);
    if (!steps.length) throw new HttpError(400, "This program has no steps yet.");
    const existing = await tx.get(db.collection(`users/${uid}/stepProgress`).where("programId", "==", programId));
    const now = FieldValue.serverTimestamp();
    let currentStepId: string;
    if (existing.empty) {
      currentStepId = steps[0].id;
      tx.set(progressRef(db, uid, currentStepId), {
        programId,
        stepId: currentStepId,
        status: "not_started",
        practiceCount: 0,
        logCounter: 0,
        startedAt: now,
        updatedAt: now,
      });
    } else {
      // Resume: the first unlocked step that isn't done, else the last unlocked one.
      const byId = new Map(existing.docs.map((d) => [d.id, d.data() as StepProgress]));
      const unlocked = steps.filter((s) => byId.has(s.id));
      currentStepId = (unlocked.find((s) => byId.get(s.id)!.status !== "completed") ?? unlocked[unlocked.length - 1] ?? steps[0]).id;
    }
    tx.set(userRef(db, uid), { currentProgramId: programId, currentStepId, updatedAt: now }, { merge: true });
    return { programId, stepId: currentStepId };
  });
}

export interface LogInput {
  programId: string;
  stepId: string;
  confidence: number;
  comment: string;
}

export async function logPractice(uid: string, input: LogInput) {
  const db = adminDb();
  const confidence = Math.round(Number(input.confidence));
  if (!(confidence >= 0 && confidence <= 4)) throw new HttpError(400, "Pick how it went.");
  const comment = String(input.comment ?? "").slice(0, 2000);
  return db.runTransaction(async (tx) => {
    const pRef = progressRef(db, uid, input.stepId);
    const pSnap = await tx.get(pRef);
    if (!pSnap.exists || pSnap.get("programId") !== input.programId) {
      throw new HttpError(403, "This step is still locked.");
    }
    const steps = await loadSteps(tx, db, input.programId);
    const step = steps.find((s) => s.id === input.stepId);
    if (!step) throw new HttpError(404, "Step not found.");
    const progress = pSnap.data() as StepProgress;
    const logNumber = (progress.logCounter ?? 0) + 1;
    const practiceCount = (progress.practiceCount ?? 0) + 1;
    const wasCompleted = progress.status === "completed";
    const plan = wasCompleted ? null : await planCompletion(tx, db, uid, step, steps, practiceCount);

    const now = FieldValue.serverTimestamp();
    const logRef = db.collection(`users/${uid}/practiceLogs`).doc();
    tx.set(logRef, {
      programId: input.programId,
      stepId: input.stepId,
      stepName: step.name,
      logNumber,
      confidence,
      comment,
      loggedAt: now,
    });
    tx.set(
      pRef,
      { practiceCount, logCounter: logNumber, lastLoggedAt: now, updatedAt: now, ...(wasCompleted ? {} : { status: "in_progress" }) },
      { merge: true },
    );
    tx.set(userRef(db, uid), { currentProgramId: input.programId, currentStepId: input.stepId, updatedAt: now }, { merge: true });
    const outcome = plan?.done ? plan.apply(tx) : { completed: false, unlocked: null };
    return { logId: logRef.id, logNumber, practiceCount, ...outcome };
  });
}

export async function setMoveStatus(uid: string, moveId: string, status: MoveStatus) {
  const db = adminDb();
  if (!["not_started", "learning", "got_it"].includes(status)) throw new HttpError(400, "Unknown status.");
  // Steps in progress that use this move and complete on moves.
  const open = await db.collection(`users/${uid}/stepProgress`).where("status", "in", ["not_started", "in_progress"]).get();
  return db.runTransaction(async (tx) => {
    const outcomes: StepOutcome[] = [];
    const applies: ((t: Transaction) => StepOutcome)[] = [];
    for (const p of open.docs) {
      const programId = p.get("programId") as string;
      const steps = await loadSteps(tx, db, programId);
      const step = steps.find((s) => s.id === p.id);
      if (!step || step.unlockRule === "sessions" || !step.moveIds?.includes(moveId)) continue;
      const plan = await planCompletion(tx, db, uid, step, steps, p.get("practiceCount") ?? 0, { moveId, status });
      if (plan.done) applies.push(plan.apply);
    }
    tx.set(db.doc(`users/${uid}/moveProgress/${moveId}`), { status, updatedAt: FieldValue.serverTimestamp() });
    for (const apply of applies) outcomes.push(apply(tx));
    return { status, completedSteps: outcomes };
  });
}

async function deleteLogs(db: Firestore, uid: string, field: "stepId" | "programId", value: string) {
  const logs = await db.collection(`users/${uid}/practiceLogs`).where(field, "==", value).get();
  const writer = db.bulkWriter();
  logs.docs.forEach((d) => writer.delete(d.ref));
  await writer.close();
}

export async function resetStep(uid: string, stepId: string) {
  const db = adminDb();
  const ref = progressRef(db, uid, stepId);
  if (!(await ref.get()).exists) throw new HttpError(404, "Nothing to reset.");
  await deleteLogs(db, uid, "stepId", stepId);
  await ref.set(
    { status: "not_started", practiceCount: 0, logCounter: 0, completedAt: null, lastLoggedAt: null, updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
}

export async function resetProgram(uid: string, programId: string) {
  const db = adminDb();
  const progress = await db.collection(`users/${uid}/stepProgress`).where("programId", "==", programId).get();
  await deleteLogs(db, uid, "programId", programId);
  const writer = db.bulkWriter();
  progress.docs.forEach((d) => writer.delete(d.ref));
  await writer.close();
  // Point "current" at the most recently touched remaining progress (fixes Bubble's "last record" bug).
  const user = await userRef(db, uid).get();
  if (user.get("currentProgramId") === programId) {
    const rest = await db.collection(`users/${uid}/stepProgress`).orderBy("updatedAt", "desc").limit(1).get();
    const next = rest.docs[0];
    await userRef(db, uid).set(
      { currentProgramId: next?.get("programId") ?? null, currentStepId: next?.id ?? null, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  }
}
