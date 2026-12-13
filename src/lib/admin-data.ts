"use client";
import { where } from "firebase/firestore";
import { useAuth } from "@/components/auth-provider";
import { useCollection } from "@/lib/hooks";
import type { Program, UserProfile } from "@/lib/types";

/** Programs the caller can edit: all for admins, their own for coaches. */
export function useEditablePrograms() {
  const { user, role } = useAuth();
  const admin = role === "admin";
  return useCollection<Program>("programs", admin ? [] : [where("ownerId", "==", user?.uid ?? "-")], admin ? "all" : `own-${user?.uid}`);
}

/** Dancers the caller coaches (admins: every user). */
export function useMyDancers() {
  const { user, role } = useAuth();
  const admin = role === "admin";
  const live = useCollection<UserProfile & { id: string }>("users", admin ? [] : [where("coachId", "==", user?.uid ?? "-")], admin ? "all" : `coach-${user?.uid}`);
  return { ...live, data: live.data.map((u) => ({ ...u, uid: u.id })) };
}
