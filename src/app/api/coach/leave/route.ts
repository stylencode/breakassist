import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { handler } from "@/lib/server/auth";

export const POST = handler(async (_req, caller) => {
  await adminDb().doc(`users/${caller.uid}`).set(
    { coachId: null, coachName: null, coachJoinedAt: null, updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
});
