"use client";
import { auth } from "@/lib/firebase/client";

/** POST/GET a route handler with the current user's ID token. Throws Error(message) on failure. */
export async function api<T = unknown>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in first.");
  const token = await user.getIdToken();
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error([data.error ?? `Request failed (${res.status}).`, data.detail].filter(Boolean).join(" "));
  return data as T;
}
