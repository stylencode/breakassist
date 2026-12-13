"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";
import { isStaff } from "@/lib/types";

/** Redirects to sign-in (keeping the path) until a user and their profile are loaded. */
export function RequireUser({ staff, children }: { staff?: boolean; children: React.ReactNode }) {
  const { loading, user, profile, role } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/signin?next=${encodeURIComponent(path)}`);
    else if (staff && !isStaff(role)) router.replace("/home");
  }, [loading, user, role, staff, path, router]);
  if (loading || !user || !profile || (staff && !isStaff(role))) return <Spinner className="min-h-dvh items-center" />;
  return <>{children}</>;
}
