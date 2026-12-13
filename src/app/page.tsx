"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";

export default function Index() {
  const { loading, user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading) router.replace(user ? "/home" : "/signin");
  }, [loading, user, router]);
  return <Spinner className="min-h-dvh items-center" />;
}
