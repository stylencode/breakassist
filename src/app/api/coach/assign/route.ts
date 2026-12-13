import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

/** A coach starts a program for one of their dancers (admins: any dancer). */
export const POST = handler<{ dancerId: string; programId: string }>(async (_req, caller, body) => {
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
  // Assigning puts the dancer on visibleTo: it shows under "My assigned programs", and a
  // selected-people program becomes visible to them.
  if (!((program.get("visibleTo") as string[] | undefined) ?? []).includes(body.dancerId)) {
    await program.ref.update({ visibleTo: FieldValue.arrayUnion(body.dancerId) });
  }
  return startProgram(body.dancerId, body.programId);
});
