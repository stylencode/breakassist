"use client";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { PageHeader, StatCard } from "@/components/admin-ui";
import { Card } from "@/components/ui";
import { useEditablePrograms, useMyDancers } from "@/lib/admin-data";
import { useCollection } from "@/lib/hooks";
import type { Move } from "@/lib/types";

export default function Overview() {
  const { profile, role } = useAuth();
  const programs = useEditablePrograms();
  const moves = useCollection<Move>("moves", [], "all");
  const people = useMyDancers();
  const dancers = role === "admin" ? people.data.filter((u) => u.role === "dancer") : people.data;
  const steps = programs.data.reduce((n, p) => n + (p.stepCount ?? 0), 0);

  return (
    <>
      <PageHeader title={`Hi, ${profile?.nickname}`} subtitle={role === "admin" ? "You manage everything in BreakAssist." : "Build your programs and follow your dancers."} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard value={programs.data.length} label={role === "admin" ? "programs" : "your programs"} />
        <StatCard value={steps} label="steps" />
        <StatCard value={moves.data.length} label="moves" />
        <StatCard value={dancers.length} label={role === "admin" ? "dancers" : "your dancers"} />
      </div>
      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        <QuickLink href="/admin/programs" title="Programs" body="Create curricula, order steps and publish when ready." />
        <QuickLink href="/admin/dancers" title="Invite dancers" body="Share your code or QR so dancers link to you." />
        <QuickLink href="/admin/moves" title="Move library" body="Edit moves and import the research CSV." />
      </div>
    </>
  );
}

function QuickLink({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link href={href}>
      <Card className="h-full p-5 hover:border-text">
        <div className="font-semibold">{title}</div>
        <div className="mt-1 text-[14px] text-muted">{body}</div>
      </Card>
    </Link>
  );
}
