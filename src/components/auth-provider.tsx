"use client";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { auth, db } from "@/lib/firebase/client";
import type { Role, UserProfile } from "@/lib/types";

interface AuthState {
  loading: boolean;
  user: User | null;
  profile: UserProfile | null;
  /** From the ID token claim, which is what security rules check. */
  role: Role;
  /** Set when the server couldn't set up the account (e.g. missing server settings). */
  error: string | null;
}

const AuthContext = createContext<AuthState>({ loading: true, user: null, profile: null, role: "dancer", error: null });
export const useAuth = () => useContext(AuthContext);

/** Nickname typed on the sign-up form, passed to the first /api/session call. */
let pendingNickname: string | undefined;
export const setPendingNickname = (n: string) => (pendingNickname = n);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, profile: null, role: "dancer", error: null });
  const unsubProfile = useRef<() => void>(undefined);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      unsubProfile.current?.();
      if (!user) {
        setState({ loading: false, user: null, profile: null, role: "dancer", error: null });
        return;
      }
      setState((s) => ({ ...s, loading: true, user }));
      let step = "contacting the server (/api/session)";
      let error: string | null = null;
      let settled = false;
      const finish = (next: Partial<AuthState>) => {
        settled = true;
        clearTimeout(watchdog);
        setState({ loading: false, user, profile: null, role: "dancer", error: null, ...next });
      };
      // Never leave people on a spinner: after 20s, say which step is stuck.
      const watchdog = setTimeout(() => {
        if (!settled) finish({ error: error ?? `Signing in got stuck while ${step}.` });
      }, 20000);
      try {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("The server didn't answer in time.")), 12000));
        const res = await Promise.race([api<{ role: Role; refresh: boolean }>("/api/session", { nickname: pendingNickname }), timeout]);
        pendingNickname = undefined;
        step = "refreshing your sign-in token";
        if (res.refresh) await user.getIdToken(true);
      } catch (e) {
        console.error("Session bootstrap failed", e);
        error = `Account setup failed: ${(e as Error).message}`;
      }
      let role: Role = "dancer";
      try {
        step = "reading your sign-in token";
        role = ((await user.getIdTokenResult()).claims.role as Role) ?? "dancer";
      } catch (e) {
        console.error(e);
      }
      step = "loading your profile from Firestore";
      unsubProfile.current = onSnapshot(
        doc(db, "users", user.uid),
        async (snap) => {
          const profile = snap.exists() ? ({ uid: user.uid, ...snap.data() } as UserProfile) : null;
          // An admin changed this user's role: pick up the new claim.
          if (profile && profile.role !== role) {
            try {
              role = ((await user.getIdTokenResult(true)).claims.role as Role) ?? "dancer";
            } catch (e) {
              console.error(e);
            }
          }
          finish({ profile, role, error: profile ? null : error ?? "Your account isn't set up yet." });
        },
        (e) => finish({ role, error: error ?? `Couldn't load your profile: ${e.message}` }),
      );
    });
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
