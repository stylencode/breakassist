import { adminDb } from "@/lib/firebase/admin";
import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

export const POST = handler<{ programId: string }>(async (_req, caller, body) => {
  if (!body.programId) throw new HttpError(400, "Missing program.");
  requireRole(caller, "dancer", "coach", "admin");
  const db = adminDb();
  const program = await db.doc(`programs/${body.programId}`).get();
  if (!program.exists) throw new HttpError(404, "Program not found.");
  if (!program.get("published") && caller.role !== "admin" && program.get("ownerId") !== caller.uid) {
    const me = await db.doc(`users/${caller.uid}`).get();
    if (!((me.get("assignedProgramIds") as string[] | undefined) ?? []).includes(body.programId)) {
      throw new HttpError(403, "This program isn't available yet.");
    }
  }
  return startProgram(caller.uid, body.programId);
});
