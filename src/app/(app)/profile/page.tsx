"use client";
import { signOut } from "firebase/auth";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { Camera, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Button, Card, Chip, ErrorText, Input } from "@/components/ui";
import { useMoveProgress, usePracticeLogs } from "@/lib/data";
import { auth, db, storage } from "@/lib/firebase/client";
import { formatDay, toMillis } from "@/lib/hooks";
import { computeStreak } from "@/lib/progress";
import { isStaff } from "@/lib/types";

const ROLE_LABEL = { dancer: "Dancer", coach: "Coach", admin: "Admin" } as const;
const PROVIDER_LABEL: Record<string, string> = { "google.com": "Google", password: "Email" };

export default function ProfilePage() {
  const { user, profile, role } = useAuth();
  const logs = usePracticeLogs();
  const moves = useMoveProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState(profile?.nickname ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const streak = useMemo(() => computeStreak(logs.data.map((l) => toMillis(l.loggedAt))), [logs.data]);
  const got = [...moves.byMove.values()].filter((s) => s === "got_it").length;
  if (!profile || !user) return null;

  async function saveNickname() {
    if (!nickname.trim()) return setError("Nickname can't be empty.");
    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "users", user!.uid), { nickname: nickname.trim().slice(0, 40), updatedAt: serverTimestamp() });
      setEditing(false);
    } catch {
      setError("Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadAvatar(file: File) {
    if (!file.type.startsWith("image/")) return setError("Pick an image.");
    if (file.size > 5 * 1024 * 1024) return setError("Pick an image under 5 MB.");
    setBusy(true);
    setError("");
    try {
      const r = ref(storage, `avatars/${user!.uid}/avatar`);
      await uploadBytes(r, file, { contentType: file.type });
      const url = await getDownloadURL(r);
      await updateDoc(doc(db, "users", user!.uid), { avatarUrl: url, updatedAt: serverTimestamp() });
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-5 pt-6">
      <div className="flex flex-col items-center pt-6">
        <button className="relative" onClick={() => fileRef.current?.click()} aria-label="Change photo">
          <Avatar name={profile.nickname} url={profile.avatarUrl} size={110} className="border-2 border-text" />
          <span className="absolute bottom-0 right-0 flex size-9 items-center justify-center rounded-full border border-border bg-surface"><Camera className="size-4" /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
        <h1 className="mt-4 text-[30px] font-bold">{profile.nickname}</h1>
        <div className="mt-2 flex gap-2">
          <Chip tone={role === "dancer" ? "neutral" : "sun"}>{ROLE_LABEL[role]}</Chip>
          {profile.createdAt && <Chip>Joined {formatDay(profile.createdAt, { month: "short", year: "numeric" })}</Chip>}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2.5">
        <Card className="py-3 text-center"><div className="text-[22px] font-bold">🔥 {streak}</div><div className="text-[12px] text-muted">day streak</div></Card>
        <Card className="py-3 text-center"><div className="text-[22px] font-bold">{logs.data.length}</div><div className="text-[12px] text-muted">sessions</div></Card>
        <Card className="py-3 text-center"><div className="text-[22px] font-bold">{got}</div><div className="text-[12px] text-muted">moves got</div></Card>
      </div>

      <Card className="mt-4 divide-y divide-border">
        {editing ? (
          <div className="flex flex-col gap-2 p-4">
            <Input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} autoFocus />
            <div className="flex gap-2">
              <Button size="sm" onClick={saveNickname} loading={busy}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setNickname(profile.nickname); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Row label="Nickname" value={profile.nickname} onClick={() => { setNickname(profile.nickname); setEditing(true); }} />
        )}
        <Row label="Email" value={profile.email} />
        <Row label="Sign-in" value={PROVIDER_LABEL[profile.signInProvider ?? ""] ?? "Email"} />
        <Row label="Coach" value={profile.coachId ? profile.coachName ?? "Linked" : "Join a coach"} href="/profile/coach" />
        {isStaff(role) && <Row label={role === "admin" ? "Admin area" : "Coach area"} value="Open" href="/admin" strong />}
        <Row label="How BreakAssist works" value="Take the tour" href="/tour" />
      </Card>
      <ErrorText>{error}</ErrorText>
      {user.providerData[0]?.providerId === "password" && !user.emailVerified && (
        <p className="mt-3 text-[13px] text-muted">Check your inbox to verify your email.</p>
      )}

      <button onClick={() => signOut(auth)} className="mt-8 w-full text-center text-[17px] font-semibold text-danger">Sign out</button>
      <p className="mt-8 text-center text-[12px] text-muted">BreakAssist by BRCO</p>
    </div>
  );
}

function Row({ label, value, href, onClick, strong }: { label: string; value: string; href?: string; onClick?: () => void; strong?: boolean }) {
  const inner = (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5 text-[16px]">
      <span className="font-medium">{label}</span>
      <span className={`flex min-w-0 items-center gap-1 truncate ${strong ? "font-semibold" : "text-muted"}`}>
        <span className="truncate">{value}</span>
        {(href || onClick) && <ChevronRight className="size-4 shrink-0" />}
      </span>
    </div>
  );
  if (href) return <Link href={href}>{inner}</Link>;
  if (onClick) return <button className="w-full text-left" onClick={onClick}>{inner}</button>;
  return inner;
}
