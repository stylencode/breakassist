import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { startProgram } from "@/lib/server/progress";

export const POST = handler<{ programId: string }>(async (_req, caller, body) => {
  if (!body.programId) throw new HttpError(400, "Missing program.");
  requireRole(caller, "dancer", "coach", "admin");
  return startProgram(caller.uid, body.programId);
});
