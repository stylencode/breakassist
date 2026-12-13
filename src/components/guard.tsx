"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "firebase/auth";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui";
import { Splash } from "@/components/splash";
import { auth } from "@/lib/firebase/client";
import { isStaff } from "@/lib/types";

/** Redirects to sign-in (keeping the path) until a user and their profile are loaded. */
export function RequireUser({ staff, children }: { staff?: boolean; children: React.ReactNode }) {
  const { loading, user, profile, role, error } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/signin?next=${encodeURIComponent(path)}`);
    else if (staff && !isStaff(role)) router.replace("/home");
  }, [loading, user, role, staff, path, router]);
  if (!loading && user && !profile) return <SetupError message={error} />;
  if (loading || !user || !profile || (staff && !isStaff(role))) return <Splash />;
  return <>{children}</>;
}

function SetupError({ message }: { message: string | null }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-5">
      <h1 className="text-[26px] font-bold">We couldn&apos;t load your account</h1>
      <p className="mt-2 text-[15px] text-muted">{message ?? "Something went wrong while setting up your account."}</p>
      <p className="mt-2 text-[13px] text-muted">If you run this app, open /api/health to check the server settings.</p>
      <div className="mt-6 flex gap-2">
        <Button onClick={() => location.reload()}>Try again</Button>
        <Button variant="secondary" onClick={() => signOut(auth)}>Sign out</Button>
      </div>
    </main>
  );
}
