"use client";
import { documentId, where } from "firebase/firestore";
import { Check, LockOpen } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, DifficultyChip, FocusChip, Spinner } from "@/components/ui";
import { useStepProgress } from "@/lib/data";
import { useCollection, useDoc } from "@/lib/hooks";
import type { Move, Step } from "@/lib/types";

function Complete() {
  const { programId, stepId } = useParams<{ programId: string; stepId: string }>();
  const next = useSearchParams().get("next"); // "programId/stepId"
  const step = useDoc<Step>(`programs/${programId}/steps/${stepId}`);
  const nextStep = useDoc<Step>(next ? `programs/${next.split("/")[0]}/steps/${next.split("/")[1]}` : null);
  const progress = useStepProgress();
  const firstMove = nextStep.data?.moveIds?.[0];
  const moves = useCollection<Move>(firstMove ? "moves" : null, [where(documentId(), "==", firstMove ?? "-")], firstMove);
  if (step.loading || nextStep.loading) return <Spinner className="min-h-dvh items-center" />;
  const count = progress.byStep.get(stepId)?.practiceCount ?? step.data?.practiceCountRequired ?? 0;
  const image = moves.data[0]?.thumbnailUrl;

  return (
    <main className="flex min-h-dvh flex-col px-5 pb-8 pt-14">
      <div className="mx-auto flex size-[150px] items-center justify-center rounded-[16px] border-2 border-text bg-sun">
        <div className="flex size-[64px] items-center justify-center rounded-full border-2 border-text">
          <Check className="size-8" />
        </div>
      </div>
      <h1 className="mt-8 text-center text-[44px] font-bold leading-none tracking-tight">Step complete</h1>
      <p className="mt-4 text-center text-[16px] text-muted">
        {step.data?.name} · {count}/{step.data?.practiceCountRequired} sessions
      </p>
      {nextStep.data ? (
        <Card className="mt-6 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="mb-4 h-[150px] w-full rounded-xl object-cover" />}
          <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide"><LockOpen className="size-5" /> Unlocked</div>
          <h2 className="mt-2 text-[26px] font-bold">{nextStep.data.name}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <FocusChip focus={nextStep.data.focus} />
            <DifficultyChip difficulty={nextStep.data.difficulty} />
            <Chip>{nextStep.data.practiceCountRequired} sessions</Chip>
          </div>
        </Card>
      ) : (
        <Card className="mt-6 p-5 text-center">
          <div className="text-[20px] font-bold">That&apos;s the whole program 🏅</div>
          <p className="mt-1 text-muted">Pick another program to keep levelling up.</p>
        </Card>
      )}
      <div className="mt-auto flex flex-col gap-2 pt-6">
        {nextStep.data && next ? (
          <ButtonLink href={`/programs/${next.split("/")[0]}/steps/${next.split("/")[1]}`}>Start next step</ButtonLink>
        ) : (
          <ButtonLink href="/programs">Browse programs</ButtonLink>
        )}
        <ButtonLink href="/home" variant="ghost">Back to home</ButtonLink>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Complete />
    </Suspense>
  );
}
