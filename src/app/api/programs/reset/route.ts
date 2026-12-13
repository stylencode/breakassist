import { handler, HttpError } from "@/lib/server/auth";
import { resetProgram } from "@/lib/server/progress";

export const POST = handler<{ programId: string }>(async (_req, caller, body) => {
  if (!body.programId) throw new HttpError(400, "Missing program.");
  await resetProgram(caller.uid, body.programId);
});
