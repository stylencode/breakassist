import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { type Caller, handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

const MAX_BULK = 500;

/** One dancer (dancerId) or many at once (dancerIds), each checked against the caller. */
async function loadDancers(db: Firestore, caller: Caller, body: { dancerId?: string; dancerIds?: string[] }) {
  const ids = [...new Set(body.dancerIds?.length ? body.dancerIds : body.dancerId ? [body.dancerId] : [])];
  if (!ids.length) throw new HttpError(400, "Pick a dancer and a program.");
  if (ids.length > MAX_BULK) throw new HttpError(400, `Pick at most ${MAX_BULK} dancers at a time.`);
  const snaps = await db.getAll(...ids.map((id) => db.doc(`users/${id}`)));
  for (const s of snaps) {
    if (!s.exists) throw new HttpError(404, "Dancer not found.");
    if (caller.role !== "admin" && s.get("coachId") !== caller.uid) throw new HttpError(403, "One of these dancers isn't linked to you.");
  }
  return snaps;
}

/**
 * A coach assigns a program to one of their dancers (admins: any dancer). With dancerId it also
 * starts it unless start is false; with dancerIds (bulk) it only shares it.
 */
export const POST = handler<{ dancerId?: string; dancerIds?: string[]; programId: string; start?: boolean }>(async (_req, caller, body) => {
  requireRole(caller, "coach", "admin");
  if (!body.programId) throw new HttpError(400, "Pick a dancer and a program.");
  const db = adminDb();
  const dancers = await loadDancers(db, caller, body);
  const program = await db.doc(`programs/${body.programId}`).get();
  if (!program.exists) throw new HttpError(404, "Program not found.");
  if (!program.get("published") && caller.role !== "admin" && program.get("ownerId") !== caller.uid) {
    throw new HttpError(403, "You can only assign published programs or your own.");
  }
  const batch = db.batch();
  dancers.forEach((d) => batch.set(d.ref, { assignedProgramIds: FieldValue.arrayUnion(body.programId) }, { merge: true }));
  await batch.commit();
  // start: false only shares the program (it appears under My assigned programs); default also starts it.
  if (body.start === false || dancers.length > 1 || body.dancerIds?.length) return { ok: true, count: dancers.length };
  return startProgram(dancers[0].id, body.programId);
});

/** Remove an assignment (one dancer or many). Progress is kept, so re-assigning resumes where they left off. */
export const DELETE = handler<{ dancerId?: string; dancerIds?: string[]; programId: string }>(async (_req, caller, body) => {
  requireRole(caller, "coach", "admin");
  if (!body.programId) throw new HttpError(400, "Pick a dancer and a program.");
  const db = adminDb();
  const dancers = await loadDancers(db, caller, body);
  const batch = db.batch();
  dancers.forEach((d) => batch.set(d.ref, { assignedProgramIds: FieldValue.arrayRemove(body.programId) }, { merge: true }));
  await batch.commit();
  return { ok: true, count: dancers.length };
});
