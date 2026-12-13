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
      let error: string | null = null;
      try {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("The server didn't answer in time.")), 12000));
        const res = await Promise.race([api<{ role: Role; refresh: boolean }>("/api/session", { nickname: pendingNickname }), timeout]);
        pendingNickname = undefined;
        if (res.refresh) await user.getIdToken(true);
      } catch (e) {
        console.error("Session bootstrap failed", e);
        error = (e as Error).message;
      }
      const claims = (await user.getIdTokenResult()).claims;
      let role = (claims.role as Role) ?? "dancer";
      // If Firestore never answers (e.g. the database wasn't created), stop spinning after 15s.
      const stall = setTimeout(
        () => setState((s) => (s.loading ? { ...s, loading: false, error: error ?? "Couldn't reach the database. Check that Firestore is created in the Firebase console." } : s)),
        10000,
      );
      unsubProfile.current = onSnapshot(
        doc(db, "users", user.uid),
        async (snap) => {
          clearTimeout(stall);
          const profile = snap.exists() ? ({ uid: user.uid, ...snap.data() } as UserProfile) : null;
          // An admin changed this user's role: pick up the new claim.
          if (profile && profile.role !== role) {
            const fresh = await user.getIdTokenResult(true);
            role = (fresh.claims.role as Role) ?? "dancer";
          }
          setState({ loading: false, user, profile, role, error: profile ? null : error ?? "Your account isn't set up yet." });
        },
        (e) => {
          clearTimeout(stall);
          setState({ loading: false, user, profile: null, role, error: error ?? e.message });
        },
      );
    });
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
