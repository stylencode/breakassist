import { handler, HttpError } from "@/lib/server/auth";
import { resetStep } from "@/lib/server/progress";

export const POST = handler<{ stepId: string }>(async (_req, caller, body) => {
  if (!body.stepId) throw new HttpError(400, "Missing step.");
  await resetStep(caller.uid, body.stepId);
});
