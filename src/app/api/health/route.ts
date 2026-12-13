import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const withTimeout = <T,>(p: Promise<T>, ms = 8000) =>
  Promise.race([p, new Promise<never>((_, r) => setTimeout(() => r(new Error(`timed out after ${ms / 1000}s`)), ms))]);

function describe(e: unknown): string {
  const err = e as { code?: string | number; message?: string };
  const msg = String(err?.message ?? e).split("\n")[0].slice(0, 300);
  if (/NOT_FOUND/.test(msg)) return `Firestore database not found: create it in Firebase console → Firestore Database. (${msg})`;
  if (/private key|PEM|DECODER|asn1|Invalid PEM/i.test(msg)) return `FIREBASE_PRIVATE_KEY is malformed. (${msg})`;
  return `${err?.code ? `${err.code}: ` : ""}${msg}`;
}

/** Setup check. Shows which settings are present and whether Firebase is reachable. Never returns secret values. Always 200 so browsers show it. */
export async function GET() {
  const env = (k: string) => !!process.env[k]?.trim();
  const key = process.env.FIREBASE_PRIVATE_KEY ?? "";
  const out: Record<string, unknown> = {
    env: {
      NEXT_PUBLIC_FIREBASE_API_KEY: env("NEXT_PUBLIC_FIREBASE_API_KEY"),
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? null,
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? null,
      NEXT_PUBLIC_FIREBASE_APP_ID: env("NEXT_PUBLIC_FIREBASE_APP_ID"),
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? null,
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID ?? null,
      FIREBASE_CLIENT_EMAIL_set: env("FIREBASE_CLIENT_EMAIL"),
      FIREBASE_PRIVATE_KEY_set: !!key.trim(),
      FIREBASE_PRIVATE_KEY_is_whole_json: key.trim().startsWith("{"),
      FIREBASE_PRIVATE_KEY_has_begin_line: key.includes("BEGIN PRIVATE KEY"),
      FIREBASE_PRIVATE_KEY_has_escaped_newlines: key.includes("\\n"),
      FIREBASE_PRIVATE_KEY_has_real_newlines: key.includes("\n"),
      ADMIN_EMAILS_count: (process.env.ADMIN_EMAILS ?? "").split(",").filter((s) => s.trim()).length,
    },
  };
  try {
    const { adminAuth, adminDb } = await import("@/lib/firebase/admin");
    try {
      await withTimeout(adminAuth().listUsers(1));
      out.auth = "ok";
    } catch (e) {
      out.auth = describe(e);
    }
    try {
      await withTimeout(adminDb().collection("moves").limit(1).get());
      out.firestore = "ok";
    } catch (e) {
      out.firestore = describe(e);
    }
  } catch (e) {
    out.adminInit = describe(e);
  }
  out.ok = out.auth === "ok" && out.firestore === "ok";
  return NextResponse.json(out);
}
