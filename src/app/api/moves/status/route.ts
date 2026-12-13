import { handler, HttpError } from "@/lib/server/auth";
import { setMoveStatus } from "@/lib/server/progress";
import type { MoveStatus } from "@/lib/types";

export const POST = handler<{ moveId: string; status: MoveStatus }>(async (_req, caller, body) => {
  if (!body.moveId) throw new HttpError(400, "Missing move.");
  return setMoveStatus(caller.uid, body.moveId, body.status);
});
