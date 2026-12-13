"use client";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect,
  updateProfile,
} from "firebase/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { setPendingNickname, useAuth } from "@/components/auth-provider";
import { Button, ErrorText, Input } from "@/components/ui";
import { AppMark, Splash } from "@/components/splash";
import { auth } from "@/lib/firebase/client";

export function Wordmark({ className = "text-[48px]" }: { className?: string }) {
  return <div className={`font-extrabold leading-none tracking-[-0.04em] ${className}`}>BreakAssist</div>;
}

function friendly(e: unknown): string {
  const code = (e as { code?: string }).code ?? "";
  if (code.includes("email-already-in-use")) return "That email already has an account. Sign in instead.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "Email or password doesn't match.";
  if (code.includes("weak-password")) return "Use at least 6 characters for your password.";
  if (code.includes("invalid-email")) return "That email doesn't look right.";
  if (code.includes("popup-closed")) return "";
  if (code.includes("too-many-requests")) return "Too many tries. Wait a minute and try again.";
  if (code.includes("unauthorized-domain")) return "This domain isn't allowed to sign in yet. Add it in Firebase → Authentication → Settings → Authorized domains.";
  if (code.includes("operation-not-allowed")) return "This sign-in method is turned off. Enable it in Firebase → Authentication → Sign-in method.";
  return (e as Error).message ?? "Something went wrong.";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Where to go after auth: ?next=/join/BRK-XXXX survives sign-up. */
function useNext() {
  const params = useSearchParams();
  const next = params.get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/home";
}

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const next = useNext();
  const { user, loading: authLoading } = useAuth();
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);

  useEffect(() => {
    if (!authLoading && user) router.replace(next);
  }, [authLoading, user, next, router]);

  // Signed in but still setting up the account: show progress instead of a form that seems to do nothing.
  if (user && authLoading) {
    return <Splash message="Signing you in…" />;
  }

  async function google() {
    setError("");
    setBusy("google");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      // Installed PWAs and some mobile browsers block popups: fall back to a full-page redirect.
      if (code.includes("popup-blocked") || code.includes("operation-not-supported")) {
        await signInWithRedirect(auth, new GoogleAuthProvider());
        return;
      }
      setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("email");
    try {
      if (mode === "signup") {
        if (!nickname.trim()) throw new Error("Pick a nickname.");
        setPendingNickname(nickname.trim());
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: nickname.trim() });
        sendEmailVerification(cred.user).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (e) {
      setError(friendly(e));
      setBusy(null);
    }
  }

  const qs = next !== "/home" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-5 py-10">
      <div className="flex items-center gap-3">
        <AppMark size={52} />
        <Wordmark className="text-[40px]" />
      </div>
      <p className="mt-3 text-[15px]">Your breaking curriculum. Train, log, level up.</p>
      <div className="relative mt-6 h-[150px] overflow-hidden rounded-[var(--radius-card)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/cypher-hero.jpg" alt="Dancers in a cypher" className="absolute inset-0 size-full object-cover" />
      </div>
      <h1 className="mt-8 text-[26px] font-bold">{mode === "signin" ? "Welcome back" : "Create account"}</h1>
      <Button variant="outline" className="mt-5 h-[50px] w-full" onClick={google} loading={busy === "google"} type="button">
        <GoogleIcon /> Continue with Google
      </Button>
      <div className="my-5 flex items-center gap-3 text-sm text-muted">
        <div className="h-px flex-1 bg-border" />
        or
        <div className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {mode === "signup" && (
          <Input placeholder="Nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} autoComplete="nickname" />
        )}
        <Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={6}
        />
        <ErrorText>{error}</ErrorText>
        <Button size="lg" type="submit" loading={busy === "email"} className="mt-1 w-full">
          {mode === "signin" ? "Sign in" : "Create account"}
        </Button>
      </form>
      <div className="mt-4 flex items-center justify-between text-[15px]">
        {mode === "signin" ? (
          <>
            <Link href="/reset" className="text-muted">Forgot password?</Link>
            <span className="text-muted">
              New here? <Link href={`/signup${qs}`} className="font-semibold text-text">Create account</Link>
            </span>
          </>
        ) : (
          <span className="text-muted">
            Have an account? <Link href={`/signin${qs}`} className="font-semibold text-text">Sign in</Link>
          </span>
        )}
      </div>
      <Link href="/welcome" className="mt-8 text-center text-[14px] text-muted underline">What is BreakAssist? Install the app</Link>
    </main>
  );
}
