import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { describeError } from "@/lib/server/auth";
import { adminEmails } from "@/lib/server/users";

export const dynamic = "force-dynamic";

/** Setup check. Shows which settings are present and whether Firebase is reachable. Never returns secret values. */
export async function GET() {
  const env = (k: string) => !!process.env[k]?.trim();
  const checks: Record<string, unknown> = {
    env: {
      NEXT_PUBLIC_FIREBASE_API_KEY: env("NEXT_PUBLIC_FIREBASE_API_KEY"),
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: env("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: env("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
      NEXT_PUBLIC_FIREBASE_APP_ID: env("NEXT_PUBLIC_FIREBASE_APP_ID"),
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? null,
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID ?? null,
      FIREBASE_CLIENT_EMAIL: env("FIREBASE_CLIENT_EMAIL"),
      FIREBASE_PRIVATE_KEY: env("FIREBASE_PRIVATE_KEY"),
      FIREBASE_PRIVATE_KEY_looks_valid: /BEGIN PRIVATE KEY/.test(process.env.FIREBASE_PRIVATE_KEY ?? ""),
      ADMIN_EMAILS_count: adminEmails().length,
    },
  };
  const projectMismatch =
    process.env.FIREBASE_PROJECT_ID && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PROJECT_ID !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (projectMismatch) checks.projectMismatch = "FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_PROJECT_ID differ";
  try {
    await adminAuth().listUsers(1);
    checks.auth = "ok";
  } catch (e) {
    checks.auth = describeError(e);
  }
  try {
    await adminDb().collection("moves").limit(1).get();
    checks.firestore = "ok";
  } catch (e) {
    checks.firestore = describeError(e);
  }
  const ok = checks.auth === "ok" && checks.firestore === "ok" && !projectMismatch;
  return NextResponse.json({ ok, ...checks }, { status: ok ? 200 : 500 });
}
