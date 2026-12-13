"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, cx, ErrorText, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { CONFIDENCE, type Program, type Step } from "@/lib/types";

interface LogResult {
  completed: boolean;
  unlocked: { programId: string; stepId: string; name: string } | null;
}

/** Bottom sheet: "How did it go?" On completion it routes to the step-complete screen. */
export function LogSheet({ program, step, sessionNumber, onClose }: { program: Program; step: Step; sessionNumber: number; onClose: () => void }) {
  const router = useRouter();
  const [confidence, setConfidence] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [pledge, setPledge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (confidence === null) return setError("Pick how confident you felt.");
    if (!pledge) return setError("Tick the box to confirm you put in the work.");
    setBusy(true);
    setError("");
    try {
      const res = await api<LogResult>("/api/practice/log", { programId: program.id, stepId: step.id, confidence, comment, pledge });
      onClose();
      if (res.completed) {
        const q = res.unlocked ? `?next=${res.unlocked.programId}/${res.unlocked.stepId}` : "";
        router.push(`/programs/${program.id}/steps/${step.id}/complete${q}`);
      }
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal>
      <button className="absolute inset-0 bg-black/35" onClick={onClose} aria-label="Close" />
      <div className="pb-safe relative w-full max-w-[560px] rounded-t-[24px] bg-surface px-6 pt-3">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" />
        <div className="text-[12px] font-bold uppercase tracking-wide">Session #{sessionNumber} · {step.name}</div>
        <h2 className="mt-1 text-[30px] font-bold">How did it go?</h2>
        <div className="mt-5 text-[15px] font-semibold text-muted">Confidence</div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {CONFIDENCE.map((c) => (
            <button
              key={c.value}
              onClick={() => setConfidence(c.value)}
              className={cx(
                "flex h-[64px] flex-col items-center justify-center gap-1 rounded-[12px] text-[12px] font-medium",
                confidence === c.value ? "bg-accent text-on-accent" : "bg-surface-2 text-muted",
              )}
            >
              <span className="text-[20px] leading-none">{c.emoji}</span>
              {c.label}
            </button>
          ))}
        </div>
        <div className="mt-5 text-[15px] font-semibold text-muted">Notes</div>
        <Textarea className="mt-3 h-24 resize-none" placeholder="What worked? What's still shaky?" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
        <label className="mt-4 flex cursor-pointer items-center gap-3 text-[14px] text-muted">
          <span className={cx("flex size-6 shrink-0 items-center justify-center rounded-md border", pledge ? "border-accent bg-accent text-on-accent" : "border-border bg-surface")}>
            {pledge && <Check className="size-4" strokeWidth={3} />}
          </span>
          <input type="checkbox" className="sr-only" checked={pledge} onChange={(e) => setPledge(e.target.checked)} />
          I put in the work for this session. No fake logs.
        </label>
        <ErrorText>{error && <span className="mt-3 block">{error}</span>}</ErrorText>
        <Button size="lg" className="mb-6 mt-5 w-full" onClick={save} loading={busy}>Save session</Button>
      </div>
    </div>
  );
}
