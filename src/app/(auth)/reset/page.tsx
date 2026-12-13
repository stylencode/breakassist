"use client";
import { sendPasswordResetEmail } from "firebase/auth";
import Link from "next/link";
import { useState } from "react";
import { Wordmark } from "@/components/auth-form";
import { Button, ErrorText, Input } from "@/components/ui";
import { auth } from "@/lib/firebase/client";

export default function ResetPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSent(true);
    } catch {
      setError("We couldn't send the email. Check the address and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-5 py-10">
      <Wordmark />
      <h1 className="mt-10 text-[26px] font-bold">Reset password</h1>
      {sent ? (
        <p className="mt-3 text-[15px] text-muted">Check {email} for a link to set a new password.</p>
      ) : (
        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <ErrorText>{error}</ErrorText>
          <Button size="lg" loading={busy}>Send reset link</Button>
        </form>
      )}
      <Link href="/signin" className="mt-5 text-[15px] font-semibold">Back to sign in</Link>
    </main>
  );
}
