import { handler, HttpError, requireRole } from "@/lib/server/auth";
import { setRole } from "@/lib/server/users";
import { ROLES, type Role } from "@/lib/types";

export const POST = handler<{ uid: string; role: Role }>(async (_req, caller, body) => {
  requireRole(caller, "admin");
  if (!body.uid || !ROLES.includes(body.role)) throw new HttpError(400, "Pick a user and a role.");
  if (body.uid === caller.uid && body.role !== "admin") throw new HttpError(400, "You can't remove your own admin role.");
  await setRole(body.uid, body.role);
  return { uid: body.uid, role: body.role };
});
