import { adminDb } from "@/lib/firebase/admin";
import { canSeeProgram, type Program } from "@/lib/types";
import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

export const POST = handler<{ programId: string }>(async (_req, caller, body) => {
  if (!body.programId) throw new HttpError(400, "Missing program.");
  requireRole(caller, "dancer", "coach", "admin");
  if (caller.role !== "admin") {
    const program = await adminDb().doc(`programs/${body.programId}`).get();
    if (!program.exists) throw new HttpError(404, "Program not found.");
    const data = program.data() as Program;
    const assigned = (await adminDb().doc(`users/${caller.uid}`).get()).get("currentProgramId") === body.programId;
    if (!assigned && data.ownerId !== caller.uid && !canSeeProgram(data, caller.uid)) throw new HttpError(404, "Program not found.");
  }
  return startProgram(caller.uid, body.programId);
});
