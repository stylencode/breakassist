"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Splash } from "@/components/splash";
import { auth } from "@/lib/firebase/client";
import { isStandalone } from "@/lib/install-prompt";

export default function Index() {
  const router = useRouter();
  // Only needs to know whether someone is signed in; don't wait for account setup.
  // Visitors who aren't signed in see the welcome page; the installed app goes straight to sign-in.
  useEffect(
    () => onAuthStateChanged(auth, (u) => router.replace(u ? "/home" : isStandalone() ? "/signin" : "/welcome")),
    [router],
  );
  return <Splash />;
}
