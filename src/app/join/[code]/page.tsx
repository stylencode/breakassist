"use client";
import { useParams } from "next/navigation";
import { RequireUser } from "@/components/guard";
import { JoinCoach } from "@/components/join-coach";
import { BackButton } from "@/components/ui";

/** Invite link target (also what the QR encodes). Signed-out visitors go to sign-in and come back here. */
export default function JoinPage() {
  const { code } = useParams<{ code: string }>();
  return (
    <RequireUser>
      <div className="mx-auto max-w-[560px] px-5 pt-5 pb-10">
        <BackButton href="/home" />
        <JoinCoach initialCode={decodeURIComponent(code)} />
      </div>
    </RequireUser>
  );
}
