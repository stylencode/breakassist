"use client";
import {
  Apple, BookOpen, CheckCircle2, Download, Flame, Laptop, ListChecks, MoreVertical, PlusSquare, Share, Smartphone, Users,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { AppMark } from "@/components/splash";
import { cx } from "@/components/ui";
import { detectPlatform, type Platform, useInstallPrompt } from "@/lib/install-prompt";

const FEATURES: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <ListChecks className="size-5" />, title: "Programs, step by step", body: "Curricula built by your coach. Each step says what to drill and how many sessions it takes." },
  { icon: <Flame className="size-5" />, title: "Log every session", body: "Tap after practice, rate how it went, keep your streak. The next step unlocks when you've put in the work." },
  { icon: <BookOpen className="size-5" />, title: "A move library", body: "Toprock, footwork, freezes, power. How-tos, cues, common mistakes and what each move leads into." },
  { icon: <Users className="size-5" />, title: "Made for crews and classes", body: "Coaches assign programs, follow progress and invite dancers with a link or QR code." },
];

const HOW = [
  { title: "Join", body: "Sign in with Google or email. Got an invite from your coach? Open it and you're linked." },
  { title: "Train", body: "Open today's step, drill the moves, then log the session in a few seconds." },
  { title: "Level up", body: "Finish steps, unlock the next ones, and watch your moves go from Learning to Got it." },
];

const STEPS: Record<Platform, { label: string; icon: ReactNode; steps: ReactNode[] }> = {
  ios: {
    label: "iPhone",
    icon: <Apple className="size-4" />,
    steps: [
      <>Open this page in <b>Safari</b>.</>,
      <>Tap <b>Share</b> <Share className="inline size-4 align-[-2px]" />. On iOS 26, tap <b>•••</b> at the bottom first, then <b>Share</b>.</>,
      <>Scroll down and tap <b>Add to Home Screen</b> <PlusSquare className="inline size-4 align-[-2px]" /> (it may be under <b>View More</b>).</>,
      <>Keep <b>Open as Web App</b> on and tap <b>Add</b>. BreakAssist is on your home screen.</>,
    ],
  },
  android: {
    label: "Android",
    icon: <Smartphone className="size-4" />,
    steps: [
      <>Open this page in <b>Chrome</b>.</>,
      <>Tap <b>Install BreakAssist</b> on this page.</>,
      <>No button? Tap the menu <MoreVertical className="inline size-4 align-[-2px]" />, then <b>Add to Home screen</b> or <b>Install app</b>.</>,
      <>Tap <b>Install</b>. BreakAssist lands in your app drawer.</>,
    ],
  },
  desktop: {
    label: "Computer",
    icon: <Laptop className="size-4" />,
    steps: [
      <>Open this page in <b>Chrome</b> or <b>Edge</b>.</>,
      <>Click <b>Install BreakAssist</b> on this page.</>,
      <>Or click the install icon <Download className="inline size-4 align-[-2px]" /> at the right end of the address bar.</>,
      <>BreakAssist opens in its own window, like any other app.</>,
    ],
  },
};

function InstallButton({ onNeedSteps, className }: { onNeedSteps: () => void; className?: string }) {
  const { canPrompt, installed, prompt } = useInstallPrompt();
  const cls = cx("inline-flex h-[52px] items-center justify-center gap-2 rounded-[var(--radius-control)] px-6 text-[17px] font-semibold", className);
  if (installed) return <Link href="/signin" className={cls}>Open BreakAssist</Link>;
  return (
    <button type="button" className={cls} onClick={async () => { if (!(canPrompt && (await prompt()))) onNeedSteps(); }}>
      <Download className="size-5" /> Install BreakAssist
    </button>
  );
}

/** A phone frame with a drawn version of the Home screen. */
function PhoneMock() {
  return (
    <div className="w-[250px] shrink-0 rounded-[2.4rem] border-[7px] border-[#111] bg-[#111] shadow-[0_30px_60px_-20px_rgba(17,17,17,0.55)]">
      <div className="overflow-hidden rounded-[1.95rem] bg-bg px-3.5 pb-5 pt-6 text-left">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-fire text-[12px] font-bold text-white">K</span>
          <div className="flex-1">
            <div className="text-[8px] text-muted">Mon, Mar 9</div>
            <div className="text-[11px] font-bold">Yo, Kiki 👋</div>
          </div>
          <span className="rounded-full bg-fire-soft px-2 py-0.5 text-[9px] font-bold text-fire-text">🔥 6</span>
        </div>
        <div className="mt-3 rounded-[10px] border border-border bg-surface p-3">
          <div className="text-[7px] font-bold uppercase tracking-wide">Continue · Breaking 101</div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1">
              <div className="text-[14px] font-bold leading-tight">Six-step + CC</div>
              <div className="mt-1 flex gap-1">
                <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[7px]">Footwork</span>
                <span className="rounded-full bg-success-soft px-1.5 py-0.5 text-[7px] text-success">Beginner</span>
              </div>
            </div>
            <svg viewBox="0 0 40 40" className="size-11 -rotate-90">
              <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-track)" strokeWidth="5" />
              <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-fire)" strokeWidth="5" strokeDasharray={`${0.66 * 100.5} 100.5`} strokeLinecap="round" />
            </svg>
          </div>
          <div className="mt-2.5 rounded-[7px] bg-accent py-1.5 text-center text-[9px] font-semibold text-on-accent">Log a session</div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {[["4", "this week"], ["3/6", "steps"], ["9", "moves"]].map(([v, l]) => (
            <div key={l} className="rounded-[8px] border border-border bg-surface px-2 py-1.5">
              <div className="text-[12px] font-bold">{v}</div>
              <div className="text-[7px] text-muted">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-[10px] border border-border bg-surface p-2.5">
          <div className="text-[8px] font-bold">This week</div>
          <div className="mt-1.5 grid grid-cols-7 gap-1">
            {[1, 1, 0, 1, 1, 0, 0].map((d, i) => (
              <span key={i} className={cx("flex aspect-square items-center justify-center rounded-full text-[7px]", d ? "bg-accent" : "bg-surface-2")}>{d ? "🔥" : ""}</span>
            ))}
          </div>
        </div>
        {["Step 1 · Toprock basics", "Step 2 · Indian step", "Step 3 · Six-step + CC"].map((s, i) => (
          <div key={s} className="mt-1.5 flex items-center gap-2 rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-[9px] font-semibold">
            {i < 2 ? <CheckCircle2 className="size-3 text-success" /> : <span className="size-3 rounded-full border-2 border-fire" />}
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Welcome() {
  const [platform, setPlatform] = useState<Platform>("desktop");
  useEffect(() => setPlatform(detectPlatform()), []);
  useEffect(() => { document.title = "BreakAssist · Your breaking curriculum"; }, []);
  const goInstall = () => document.getElementById("install")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="min-h-dvh overflow-x-hidden bg-bg">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/welcome" className="flex items-center gap-2">
            <AppMark size={34} />
            <span className="text-[18px] font-extrabold tracking-[-0.03em]">BreakAssist</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-3">
            <a href="#features" className="hidden px-3 py-2 text-[14px] font-semibold text-muted hover:text-text sm:block">Features</a>
            <a href="#install" className="hidden px-3 py-2 text-[14px] font-semibold text-muted hover:text-text sm:block">Install</a>
            <Link href="/signin" className="rounded-[10px] bg-accent px-4 py-2 text-[14px] font-semibold text-on-accent">Sign in</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 -z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/cypher-dark.jpg" alt="" className="size-full object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/45 to-bg" />
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-12 px-5 pb-16 pt-14 md:flex-row md:justify-between md:pb-24 md:pt-24">
          <div className="max-w-xl text-center text-white md:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold backdrop-blur">
              <span className="size-2 rounded-full bg-fire" /> For b-boys, b-girls and the coaches who train them
            </span>
            <h1 className="mt-5 text-[44px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[60px]">
              Your breaking curriculum.<br />
              <span className="text-fire">Train. Log. Level up.</span>
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-white/85">
              Follow a program step by step, log every practice session, and build a move library you actually remember.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:justify-start">
              <Link href="/signup" className="inline-flex h-[52px] items-center justify-center rounded-[var(--radius-control)] bg-fire px-7 text-[17px] font-semibold text-white">
                Get started, it&apos;s free
              </Link>
              <InstallButton onNeedSteps={goInstall} className="bg-white/15 text-white backdrop-blur hover:bg-white/25" />
            </div>
            <p className="mt-4 text-[14px] text-white/70">
              Already have an account? <Link href="/signin" className="font-semibold text-white underline">Sign in</Link>
            </p>
          </div>
          <div className="relative">
            <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-fire/30 blur-3xl" />
            <div className="rotate-[-3deg]"><PhoneMock /></div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
        <p className="text-center text-[12px] font-bold uppercase tracking-[0.2em] text-fire-text">What&apos;s inside</p>
        <h2 className="mt-2 text-center text-[32px] font-extrabold tracking-[-0.03em]">Everything between &ldquo;I want to break&rdquo; and the cypher</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-[var(--radius-card)] border border-border bg-surface p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex size-11 items-center justify-center rounded-[12px] bg-sun text-info">{f.icon}</div>
              <h3 className="mt-4 text-[18px] font-bold">{f.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-accent py-16 text-on-accent">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-[32px] font-extrabold tracking-[-0.03em]">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW.map((h, i) => (
              <div key={h.title} className="rounded-[var(--radius-card)] bg-white/[0.06] p-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-fire text-[17px] font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 text-[20px] font-bold">{h.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-white/70">{h.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Install */}
      <section id="install" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-16">
        <p className="text-center text-[12px] font-bold uppercase tracking-[0.2em] text-fire-text">Install</p>
        <h2 className="mt-2 text-center text-[32px] font-extrabold tracking-[-0.03em]">Put it on your home screen</h2>
        <p className="mt-3 text-center text-[15px] text-muted">No app store needed. It opens full screen, like any other app.</p>
        <div className="mx-auto mt-8 flex w-fit gap-1 rounded-[12px] bg-surface-2 p-1">
          {(Object.keys(STEPS) as Platform[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatform(p)}
              className={cx("flex h-9 items-center gap-1.5 rounded-[9px] px-4 text-[14px] font-semibold", platform === p ? "bg-surface shadow-sm" : "text-muted")}
            >
              {STEPS[p].icon} {STEPS[p].label}
            </button>
          ))}
        </div>
        <ol className="mt-6 flex flex-col gap-3">
          {STEPS[platform].steps.map((s, i) => (
            <li key={i} className="flex gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-[15px] leading-relaxed">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-[14px] font-bold text-on-accent">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        {platform !== "ios" && (
          <div className="mt-6 text-center">
            <InstallButton onNeedSteps={() => {}} className="bg-accent text-on-accent" />
          </div>
        )}
      </section>

      <footer className="border-t border-border py-10 text-center">
        <div className="flex items-center justify-center gap-2">
          <AppMark size={28} />
          <span className="font-extrabold tracking-[-0.03em]">BreakAssist</span>
        </div>
        <p className="mt-3 text-[14px] text-muted">
          <Link href="/signin" className="font-semibold text-text underline">Sign in</Link> · <Link href="/signup" className="font-semibold text-text underline">Create an account</Link>
        </p>
      </footer>
    </div>
  );
}
