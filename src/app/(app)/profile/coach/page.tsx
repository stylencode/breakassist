"use client";
import { JoinCoach } from "@/components/join-coach";
import { BackButton } from "@/components/ui";

export default function CoachPage() {
  return (
    <div className="px-5 pt-5 pb-10">
      <BackButton href="/profile" />
      <JoinCoach />
    </div>
  );
}
