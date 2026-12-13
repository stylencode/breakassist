import { handler, HttpError } from "@/lib/server/auth";
import { logPractice, type LogInput } from "@/lib/server/progress";

export const POST = handler<LogInput & { pledge?: boolean }>(async (_req, caller, body) => {
  if (!body.programId || !body.stepId) throw new HttpError(400, "Missing step.");
  if (!body.pledge) throw new HttpError(400, "Tick the box to confirm you put in the work.");
  return logPractice(caller.uid, body);
});
