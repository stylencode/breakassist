import "server-only";
import type { DecodedIdToken } from "firebase-admin/auth";
import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";
import type { Role } from "@/lib/types";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface Caller {
  uid: string;
  role: Role;
  token: DecodedIdToken;
}

export async function getCaller(req: Request): Promise<Caller> {
  const header = req.headers.get("authorization") ?? "";
  const idToken = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!idToken) throw new HttpError(401, "Sign in first.");
  const auth = adminAuth(); // config errors surface as 500s with a clear log, not as "expired"
  try {
    const token = await auth.verifyIdToken(idToken);
    const role = (token.role as Role | undefined) ?? "dancer";
    return { uid: token.uid, role, token };
  } catch (e) {
    console.error("verifyIdToken failed", e);
    const code = (e as { code?: string }).code ?? "";
    if (code.includes("project") || code.includes("audience") || code.includes("argument")) {
      throw new HttpError(500, "Server setup: the ID token is for a different Firebase project than FIREBASE_PROJECT_ID.");
    }
    throw new HttpError(401, "Your session expired. Sign in again.");
  }
}

export function requireRole(caller: Caller, ...roles: Role[]) {
  if (!roles.includes(caller.role)) throw new HttpError(403, "You don't have access to this.");
}

/** Wraps a route handler: JSON in, JSON out, HttpError → status. */
export function handler<T>(fn: (req: Request, caller: Caller, body: T) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      const caller = await getCaller(req);
      const body = req.method === "GET" ? ({} as T) : ((await req.json().catch(() => ({}))) as T);
      const result = await fn(req, caller, body);
      return NextResponse.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "Something went wrong. Try again.", detail: describeError(e) }, { status: 500 });
    }
  };
}

/** Short, secret-free description of a server error, to help diagnose setup problems. */
export function describeError(e: unknown): string {
  const err = e as { code?: string | number; message?: string };
  const msg = String(err?.message ?? e).split("\n")[0].slice(0, 200);
  if (/NOT_FOUND/.test(msg) && /database/i.test(msg)) return "Firestore database not created yet (Firebase console → Firestore Database → Create database).";
  if (/FIREBASE_CLIENT_EMAIL|FIREBASE_PRIVATE_KEY/.test(msg)) return msg;
  if (/private key|PEM|DECODER|asn1/i.test(msg)) return "FIREBASE_PRIVATE_KEY is malformed. Paste the whole key including the BEGIN/END lines.";
  if (/PERMISSION_DENIED|insufficient permission/i.test(msg)) return "The service account lacks permission. Use the key from Project settings → Service accounts.";
  return `${err?.code ? `${err.code}: ` : ""}${msg}`;
}
