import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { normalizeInviteCode } from "@/lib/invite";
import { handler, HttpError } from "@/lib/server/auth";

export const POST = handler<{ code: string }>(async (_req, caller, body) => {
  const code = normalizeInviteCode(String(body.code ?? ""));
  if (!code) throw new HttpError(400, "Invite codes look like BRK-4Q7X.");
  const db = adminDb();
  const invite = await db.doc(`inviteCodes/${code}`).get();
  if (!invite.exists || !invite.get("active")) throw new HttpError(404, "That code isn't active. Ask your coach for a new one.");
  const coachId = invite.get("coachId") as string;
  if (coachId === caller.uid) throw new HttpError(400, "That's your own invite code.");
  const coach = await db.doc(`users/${coachId}`).get();
  const coachName = (coach.get("nickname") as string) ?? "your coach";
  await db.doc(`users/${caller.uid}`).set(
    { coachId, coachName, coachJoinedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
  return { coachId, coachName };
});
