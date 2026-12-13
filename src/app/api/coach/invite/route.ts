import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { generateInviteCode } from "@/lib/invite";
import { handler, requireRole } from "@/lib/server/auth";

async function newCode(coachId: string, previous?: string | null) {
  const db = adminDb();
  for (let i = 0; i < 10; i++) {
    const code = generateInviteCode();
    const ref = db.doc(`inviteCodes/${code}`);
    const created = await db.runTransaction(async (tx) => {
      if ((await tx.get(ref)).exists) return false;
      tx.set(ref, { coachId, active: true, createdAt: FieldValue.serverTimestamp() });
      if (previous) tx.set(db.doc(`inviteCodes/${previous}`), { active: false }, { merge: true });
      tx.set(db.doc(`users/${coachId}`), { inviteCode: code }, { merge: true });
      return true;
    });
    if (created) return code;
  }
  throw new Error("Could not generate a unique invite code.");
}

/** GET: the caller's invite code, created on first use. */
export const GET = handler(async (_req, caller) => {
  requireRole(caller, "coach", "admin");
  const user = await adminDb().doc(`users/${caller.uid}`).get();
  const code = (user.get("inviteCode") as string | undefined) ?? (await newCode(caller.uid));
  return { code };
});

/** POST: regenerate. The old code stops working; linked dancers stay linked. */
export const POST = handler(async (_req, caller) => {
  requireRole(caller, "coach", "admin");
  const user = await adminDb().doc(`users/${caller.uid}`).get();
  return { code: await newCode(caller.uid, user.get("inviteCode") as string | undefined) };
});
