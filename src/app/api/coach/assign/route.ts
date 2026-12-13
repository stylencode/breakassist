import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

/** A coach assigns (and starts) a program for one of their dancers (admins: any dancer). */
export const POST = handler<{ dancerId: string; programId: string; start?: boolean }>(async (_req, caller, body) => {
  requireRole(caller, "coach", "admin");
  if (!body.dancerId || !body.programId) throw new HttpError(400, "Pick a dancer and a program.");
  const db = adminDb();
  const dancer = await db.doc(`users/${body.dancerId}`).get();
  if (!dancer.exists) throw new HttpError(404, "Dancer not found.");
  if (caller.role !== "admin" && dancer.get("coachId") !== caller.uid) throw new HttpError(403, "This dancer isn't linked to you.");
  const program = await db.doc(`programs/${body.programId}`).get();
  if (!program.exists) throw new HttpError(404, "Program not found.");
  if (!program.get("published") && caller.role !== "admin" && program.get("ownerId") !== caller.uid) {
    throw new HttpError(403, "You can only assign published programs or your own.");
  }
  await db.doc(`users/${body.dancerId}`).set({ assignedProgramIds: FieldValue.arrayUnion(body.programId) }, { merge: true });
  // start: false only shares the program (it appears under "From your coach"); default also starts it.
  if (body.start === false) return { ok: true };
  return startProgram(body.dancerId, body.programId);
});

/** Remove an assignment. Progress is kept, so re-assigning resumes where they left off. */
export const DELETE = handler<{ dancerId: string; programId: string }>(async (_req, caller, body) => {
  requireRole(caller, "coach", "admin");
  if (!body.dancerId || !body.programId) throw new HttpError(400, "Pick a dancer and a program.");
  const db = adminDb();
  const dancer = await db.doc(`users/${body.dancerId}`).get();
  if (!dancer.exists) throw new HttpError(404, "Dancer not found.");
  if (caller.role !== "admin" && dancer.get("coachId") !== caller.uid) throw new HttpError(403, "This dancer isn't linked to you.");
  await dancer.ref.set({ assignedProgramIds: FieldValue.arrayRemove(body.programId) }, { merge: true });
  return { ok: true };
});
