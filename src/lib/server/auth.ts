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
  try {
    const token = await adminAuth().verifyIdToken(idToken);
    const role = (token.role as Role | undefined) ?? "dancer";
    return { uid: token.uid, role, token };
  } catch {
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
      return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
    }
  };
}
