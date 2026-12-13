import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type { Role } from "@/lib/types";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** Sets the role on both the custom claim (what rules check) and the user doc (what the UI lists). */
export async function setRole(uid: string, role: Role) {
  const auth = adminAuth();
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(user.customClaims ?? {}), role });
  await adminDb().doc(`users/${uid}`).set({ role, roleUpdatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
