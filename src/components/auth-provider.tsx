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
}

const AuthContext = createContext<AuthState>({ loading: true, user: null, profile: null, role: "dancer" });
export const useAuth = () => useContext(AuthContext);

/** Nickname typed on the sign-up form, passed to the first /api/session call. */
let pendingNickname: string | undefined;
export const setPendingNickname = (n: string) => (pendingNickname = n);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, profile: null, role: "dancer" });
  const unsubProfile = useRef<() => void>(undefined);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      unsubProfile.current?.();
      if (!user) {
        setState({ loading: false, user: null, profile: null, role: "dancer" });
        return;
      }
      try {
        const res = await api<{ role: Role; refresh: boolean }>("/api/session", { nickname: pendingNickname });
        pendingNickname = undefined;
        if (res.refresh) await user.getIdToken(true);
      } catch (e) {
        console.error("Session bootstrap failed", e);
      }
      const claims = (await user.getIdTokenResult()).claims;
      let role = (claims.role as Role) ?? "dancer";
      unsubProfile.current = onSnapshot(
        doc(db, "users", user.uid),
        async (snap) => {
          const profile = snap.exists() ? ({ uid: user.uid, ...snap.data() } as UserProfile) : null;
          // An admin changed this user's role: pick up the new claim.
          if (profile && profile.role !== role) {
            const fresh = await user.getIdTokenResult(true);
            role = (fresh.claims.role as Role) ?? "dancer";
          }
          setState({ loading: false, user, profile, role });
        },
        () => setState({ loading: false, user, profile: null, role }),
      );
    });
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
