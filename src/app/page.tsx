"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { Spinner } from "@/components/ui";

export default function Index() {
  const router = useRouter();
  // Only needs to know whether someone is signed in; don't wait for account setup.
  useEffect(() => onAuthStateChanged(auth, (u) => router.replace(u ? "/home" : "/signin")), [router]);
  return <Spinner className="min-h-dvh items-center" />;
}
