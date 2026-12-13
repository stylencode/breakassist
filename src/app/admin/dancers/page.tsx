"use client";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Banner, PageHeader, Table } from "@/components/admin-ui";
import { Avatar, Button, Card, Chip, Empty, Spinner } from "@/components/ui";
import { useMyDancers } from "@/lib/admin-data";
import { api } from "@/lib/api";
import { formatDay, useCollection } from "@/lib/hooks";
import type { Program } from "@/lib/types";
import { where } from "firebase/firestore";

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");

export default function Dancers() {
  const router = useRouter();
  const { user, role } = useAuth();
  const people = useMyDancers();
  const programs = useCollection<Program>("programs", [where("published", "==", true), where("visibility", "==", "everyone")], "published");
  const [code, setCode] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = code ? `${appUrl()}/join/${code}` : "";

  const load = useCallback(async (regenerate = false) => {
    setBusy(true);
    try {
      const res = await api<{ code: string }>("/api/coach/invite", regenerate ? {} : undefined);
      setCode(res.code);
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (link) QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: "#111111", light: "#ffffff" } }).then(setQr);
  }, [link]);

  // Admins see everyone they coach here; the full user list lives under Users & roles.
  const dancers = useMemo(() => people.data.filter((u) => u.coachId === user?.uid), [people.data, user?.uid]);
  const programName = (id?: string | null) => programs.data.find((p) => p.id === id)?.title;

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  function regenerate() {
    if (confirm("Make a new code? The old code and QR stop working. Dancers already linked stay linked.")) load(true);
  }

  return (
    <>
      <PageHeader
        title="Invite dancers"
        subtitle="Share your code or QR. Dancers who join are linked to you as their coach."
        actions={
          <>
            {qr && <a href={qr} download={`breakassist-invite-${code}.png`}><Button variant="secondary">Download QR</Button></a>}
            <Button onClick={copy} disabled={!link}>{copied ? "Copied" : "Copy invite link"}</Button>
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[400px_1fr]">
        <Card className="flex h-fit flex-col items-center p-6">
          <div className="self-start font-semibold">Your invite</div>
          <div className="mt-4 flex size-[200px] items-center justify-center rounded-[12px] border border-border p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qr ? <img src={qr} alt={`QR code for ${link}`} className="size-full" /> : <Spinner className="py-0" />}
          </div>
          <div className="mt-5 text-[11px] font-medium tracking-wider text-muted">INVITE CODE</div>
          <div className="text-[32px] font-bold tracking-wider">{code ?? "…"}</div>
          <div className="mt-3 flex w-full items-center justify-between rounded-[8px] bg-surface-2 px-3 py-2 text-[13px]">
            <span className="truncate text-muted">{link.replace(/^https?:\/\//, "")}</span>
            <button className="font-semibold" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
          </div>
          <Button variant="ghost" className="mt-3" onClick={regenerate} loading={busy}>Regenerate code</Button>
          <p className="mt-2 text-center text-[12px] text-muted">Regenerating stops the old code. Dancers already linked stay linked.</p>
        </Card>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">Joined with your code</div>
            <Chip tone="sun">{dancers.length} dancers</Chip>
          </div>
          {people.loading ? (
            <Spinner />
          ) : dancers.length === 0 ? (
            <Empty title="No dancers yet">Show your QR at class. Dancers scan it with their phone camera, or open Profile → Coach in BreakAssist.</Empty>
          ) : (
            <Table head={["Dancer", "Joined", "Program", "Status"]} className="[&_table]:min-w-[480px]">
              {dancers.map((d) => (
                <tr key={d.uid} className="cursor-pointer hover:bg-bg" onClick={() => router.push(`/admin/dancers/${d.uid}`)}>
                  <td className="px-4 py-3"><span className="flex items-center gap-3 font-semibold"><Avatar name={d.nickname} url={d.avatarUrl} size={28} />{d.nickname}</span></td>
                  <td className="px-4 py-3 text-muted">{formatDay(d.coachJoinedAt)}</td>
                  <td className="px-4 py-3 text-muted">{programName(d.currentProgramId) ?? "Not assigned"}</td>
                  <td className="px-4 py-3">{d.currentProgramId ? <Chip tone="success" className="h-6 text-[11px]">Active</Chip> : <Chip tone="fire" className="h-6 text-[11px]">Assign program</Chip>}</td>
                </tr>
              ))}
            </Table>
          )}
          <div className="mt-4"><Banner>Tip: show the QR on your phone at class. Dancers scan it from Profile → Coach, or with their camera app.</Banner></div>
          {role === "admin" && <p className="text-[13px] text-muted">As an admin you can open any dancer from Users &amp; roles.</p>}
        </div>
      </div>
    </>
  );
}
