"use client";
import { Check, User } from "lucide-react";
import { useCallback, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { QrScanner } from "@/components/qr-scanner";
import { Avatar, Button, ButtonLink, cx, ErrorText, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite";

/** Pulls a code out of a scanned link (…/join/BRK-4Q7X) or raw text. */
function codeFrom(text: string) {
  const m = text.match(/join\/([A-Za-z0-9-]+)/);
  return normalizeInviteCode(m ? m[1] : text);
}

export function JoinCoach({ initialCode }: { initialCode?: string }) {
  const { profile } = useAuth();
  const [tab, setTab] = useState<"scan" | "code">(initialCode ? "code" : "scan");
  const [code, setCode] = useState(initialCode ? (normalizeInviteCode(initialCode) ?? initialCode) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState<string | null>(null);

  const join = useCallback(async (raw: string) => {
    const c = codeFrom(raw);
    if (!c) return setError("Invite codes look like BRK-4Q7X.");
    setBusy(true);
    setError("");
    try {
      const res = await api<{ coachName: string }>("/api/coach/join", { code: c });
      setJoined(res.coachName);
    } catch (e) {
      setError((e as Error).message);
      setTab("code");
      setCode(c);
    } finally {
      setBusy(false);
    }
  }, []);

  async function leave() {
    if (!confirm("Leave your coach? They will stop seeing your progress.")) return;
    setBusy(true);
    try {
      await api("/api/coach/leave", {});
    } finally {
      setBusy(false);
    }
  }

  if (joined) {
    return (
      <div className="flex flex-col items-center pt-10 text-center">
        <div className="flex size-[120px] items-center justify-center rounded-[16px] border-2 border-text bg-sun">
          <Check className="size-12" />
        </div>
        <h1 className="mt-8 text-[36px] font-bold leading-tight">You&apos;re in!</h1>
        <p className="mt-3 text-[16px] text-muted">{joined} is now your coach. They can see your program progress and practice logs.</p>
        <ButtonLink href="/home" className="mt-8 w-full">Go to home</ButtonLink>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mt-6 text-[32px] font-bold leading-tight">Join your coach</h1>
      <p className="mt-1 text-[16px] text-muted">Scan the QR code your coach shows you, or type their invite code.</p>

      {profile?.coachId && (
        <div className="mt-5 flex items-center gap-3 rounded-[12px] border border-border bg-surface p-4">
          <Avatar name={profile.coachName ?? "Coach"} size={40} />
          <div className="flex-1">
            <div className="text-[13px] text-muted">Your coach</div>
            <div className="font-semibold">{profile.coachName ?? "Linked"}</div>
          </div>
          <Button variant="danger" size="sm" onClick={leave} loading={busy}>Leave</Button>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-[12px] bg-surface-2 p-1">
        {(["scan", "code"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx("h-10 rounded-[10px] text-[15px] font-semibold", tab === t ? "bg-surface text-text" : "text-muted")}>
            {t === "scan" ? "Scan QR" : "Enter code"}
          </button>
        ))}
      </div>

      {tab === "scan" ? (
        <div className="mt-4"><QrScanner onResult={join} /></div>
      ) : (
        <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); join(code); }}>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="BRK-4Q7X"
            className="h-[60px] text-center font-mono text-[24px] font-bold tracking-[0.2em]"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={9}
          />
          <Button size="lg" loading={busy}>Join coach</Button>
        </form>
      )}
      <ErrorText>{error && <span className="mt-3 block">{error}</span>}</ErrorText>
      <p className="mt-5 flex gap-2 text-[13px] text-muted">
        <User className="size-4 shrink-0" /> Your coach will see your program progress and practice logs. You can leave anytime from Profile.
      </p>
    </div>
  );
}
