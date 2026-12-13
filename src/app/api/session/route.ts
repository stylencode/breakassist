import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { handler } from "@/lib/server/auth";
import { adminEmails, setRole } from "@/lib/server/users";
import type { Role } from "@/lib/types";

/**
 * Called by the client after every sign-in. Creates users/{uid} on first sign-in,
 * grants admin to ADMIN_EMAILS (verified email or Google), and keeps the role claim
 * in sync with the user doc. Returns refresh: true when the client must refresh its token.
 */
export const POST = handler<{ nickname?: string }>(async (_req, caller, body) => {
  const db = adminDb();
  const record = await adminAuth().getUser(caller.uid);
  const email = (record.email ?? "").toLowerCase();
  const provider = record.providerData[0]?.providerId ?? "password";
  const verified = record.emailVerified || provider === "google.com";
  const isAdminEmail = !!email && verified && adminEmails().includes(email);

  const ref = db.doc(`users/${caller.uid}`);
  const snap = await ref.get();
  let role: Role = (snap.get("role") as Role | undefined) ?? "dancer";
  if (!snap.exists) {
    const nickname =
      String(body.nickname ?? "").trim().slice(0, 40) || record.displayName || email.split("@")[0] || "Dancer";
    role = isAdminEmail ? "admin" : "dancer";
    await ref.set({
      nickname,
      email,
      avatarUrl: record.photoURL ?? null,
      role,
      signInProvider: provider,
      coachId: null,
      currentProgramId: null,
      currentStepId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    if (isAdminEmail && role !== "admin") role = "admin";
    if (snap.get("email") !== email) await ref.set({ email }, { merge: true });
  }

  const claimRole = (record.customClaims?.role as Role | undefined) ?? "dancer";
  const needsClaim = claimRole !== role || !record.customClaims?.role;
  if (needsClaim || snap.get("role") !== role) await setRole(caller.uid, role);
  return { role, refresh: needsClaim };
});
