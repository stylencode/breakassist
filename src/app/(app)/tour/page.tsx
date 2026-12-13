"use client";
import { Check, ChevronLeft, Lock, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AppMark } from "@/components/splash";
import { Button, cx } from "@/components/ui";
import { markTourSeen } from "@/lib/tour";

/** The app tour: six screens, designed in Figma ("BreakAssist — App tour"). */
export default function TourPage() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const last = SLIDES.length - 1;
  const s = SLIDES[i];

  const finish = useCallback(() => {
    markTourSeen();
    router.replace("/home");
  }, [router]);
  const next = useCallback(() => (i === last ? finish() : setI(i + 1)), [i, last, finish]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  // Arrow keys, and swipe left/right on phones.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") back();
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, finish]);
  const touchX = useRef<number | null>(null);

  return (
    <main
      className="flex min-h-dvh flex-col px-6 pb-[max(34px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx < -50) next();
        if (dx > 50) back();
      }}
    >
      <header className="flex h-11 items-center gap-3">
        <button type="button" onClick={back} aria-label="Back" className={cx("-ml-1 flex size-8 items-center justify-center", i === 0 && "invisible")}>
          <ChevronLeft className="size-6" />
        </button>
        <div className="flex flex-1 gap-1" aria-label={`Screen ${i + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, j) => (
            <span key={j} className={cx("h-1 flex-1 rounded-full transition-colors", j <= i ? "bg-fire" : "bg-track")} />
          ))}
        </div>
        <button type="button" onClick={finish} className={cx("text-[15px] font-semibold text-muted", i === last && "invisible")}>Skip</button>
      </header>

      <div key={i} className="flex flex-1 flex-col animate-[tour-in_.28s_ease-out]">
        <div className={cx("relative mt-5 flex h-[360px] flex-col overflow-hidden rounded-[24px] p-6", s.panel)}>{s.illo}</div>
        <div className="mt-7">
          <div className="text-[12px] font-bold uppercase tracking-wide text-fire-text">{s.kicker}</div>
          <h1 className="mt-2.5 text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em]">{s.title}</h1>
          <p className="mt-2.5 text-[16px] leading-[1.45] text-muted">{s.body}</p>
        </div>
      </div>

      <Button size="lg" className="mt-6 w-full" onClick={next}>{s.cta}</Button>
    </main>
  );
}

// ---------- illustrations (small drawn versions of real screens) ----------

function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold", className)}>{children}</span>;
}
function Mini({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-[14px] border border-border bg-surface", className)}>{children}</div>;
}

function ProgramMini({ title, steps, cover, pos, assigned }: { title: string; steps: number; cover?: string; pos?: string; assigned?: boolean }) {
  return (
    <Mini className="overflow-hidden">
      <div className="relative flex h-[92px] items-end overflow-hidden bg-[#9a9a98] px-3.5 pb-2.5 text-[22px] font-bold text-white">
        {cover && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: pos }} />
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        </>}
        <span className="relative">{title}</span>
      </div>
      <div className="flex flex-wrap gap-1.5 px-3 py-2">
        <Pill className="bg-success-soft text-success">Beginner</Pill>
        <Pill className="bg-surface-2">{steps} steps</Pill>
        {assigned && <Pill className="bg-fire-soft text-fire-text">From your coach</Pill>}
      </div>
    </Mini>
  );
}

function StepMini({ n, title, sub, state }: { n: number; title: string; sub: string; state: "done" | "current" | "locked" }) {
  return (
    <Mini className={cx("flex items-center gap-3 p-3", state === "current" && "border-2 border-fire")}>
      <span className={cx("flex size-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold",
        state === "done" ? "bg-success-soft text-success" : state === "current" ? "bg-fire-soft text-fire-text" : "bg-surface-2 text-muted")}>
        {state === "done" ? <Check className="size-4" strokeWidth={3} /> : state === "locked" ? <Lock className="size-3.5" /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <div className={cx("truncate text-[15px] font-semibold", state === "locked" && "text-muted")}>{title}</div>
        <div className="text-[12px] text-muted">{sub}</div>
      </div>
      {state === "current" && (
        <span className="relative flex size-10 items-center justify-center">
          <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
            <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-track)" strokeWidth="5" />
            <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-fire)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${0.66 * 100.5} 100.5`} />
          </svg>
          <span className="text-[11px] font-bold">2/3</span>
        </span>
      )}
    </Mini>
  );
}

const CONF = [["😵", "Lost"], ["😬", "Shaky"], ["🙂", "Okay"], ["😎", "Confident"], ["🔥", "Nailed"]];

function MoveMini({ name, meta, status }: { name: string; meta: string; status: "got" | "learning" | "new" }) {
  return (
    <Mini className="flex items-center gap-2.5 p-3">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold">{name}</div>
        <div className="text-[12px] text-muted">{meta}</div>
      </div>
      {status === "got" ? <Pill className="bg-success-soft text-success">Got it</Pill>
        : status === "learning" ? <Pill className="bg-fire-soft text-fire-text">Learning</Pill>
        : <Pill className="bg-surface-2 text-muted">New</Pill>}
    </Mini>
  );
}

const SLIDES: { kicker: string; title: string; body: string; cta: string; panel: string; illo: ReactNode }[] = [
  {
    kicker: "Welcome",
    title: "Your breaking curriculum, in your pocket",
    body: "BreakAssist walks you from your first toprock to your first freeze. Here's how it works, in five quick screens.",
    cta: "Show me around",
    panel: "bg-[#070707] items-center justify-end gap-3.5 pb-7",
    illo: (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/cypher-dark-square.jpg" alt="" className="absolute inset-0 size-full object-cover object-[50%_40%]" aria-hidden />
        <span className="absolute inset-0 bg-gradient-to-b from-transparent via-black/25 to-black/90" aria-hidden />
        <AppMark size={72} className="relative ring-1 ring-white/15 shadow-[0_14px_40px_-10px_rgba(255,95,0,0.6)]" />
        <div className="relative text-[28px] font-extrabold leading-none tracking-[-0.03em] text-white">BreakAssist</div>
        <div className="relative flex gap-1.5">
          {["Train", "Log", "Level up"].map((w) => <Pill key={w} className="bg-fire text-white">{w}</Pill>)}
        </div>
      </>
    ),
  },
  {
    kicker: "1 · Programs",
    title: "Pick a program, or get one from your coach",
    body: "Programs assigned to you show up first. Everything else open to everyone is under All available programs.",
    cta: "Next",
    panel: "bg-sun gap-2.5",
    illo: (
      <>
        <div className="text-[11px] font-bold tracking-wide text-info">MY ASSIGNED PROGRAMS</div>
        <ProgramMini title="Breaking 101" steps={6} cover="/images/programs/starter-101.jpg" pos="50% 25%" assigned />
        <div className="text-[11px] font-bold tracking-wide text-info">ALL AVAILABLE PROGRAMS</div>
        <ProgramMini title="Breaking 201" steps={3} cover="/images/programs/starter-201.jpg" pos="50% 55%" />
      </>
    ),
  },
  {
    kicker: "2 · Steps",
    title: "Work through it one step at a time",
    body: "Each step tells you what to drill and how many sessions it takes. Finish the sessions and the next step unlocks.",
    cta: "Next",
    panel: "bg-surface-2 gap-2",
    illo: (
      <>
        <StepMini n={1} title="Toprock basics" sub="Week 1 · 3/3 sessions" state="done" />
        <StepMini n={2} title="Indian step" sub="Week 2 · 3/3 sessions" state="done" />
        <StepMini n={3} title="Six-step + CC" sub="Week 3 · 2/3 sessions" state="current" />
        <StepMini n={4} title="Baby freeze" sub="Week 4 · locked" state="locked" />
      </>
    ),
  },
  {
    kicker: "3 · Log",
    title: "Log every practice in seconds",
    body: "After you train, tap Log a session, rate how it felt and add a note. That's what moves you forward.",
    cta: "Next",
    panel: "bg-surface-2 justify-end",
    illo: (
      <Mini className="flex flex-col items-center gap-2.5 rounded-[20px] p-4">
        <span className="h-[5px] w-9 rounded-full bg-border" />
        <div className="w-full text-[10px] font-bold">SESSION #3 · SIX-STEP + CC</div>
        <div className="w-full text-[22px] font-bold">How did it go?</div>
        <div className="flex gap-1.5">
          {CONF.map(([e, l], k) => (
            <span key={l} className={cx("flex h-14 w-[50px] flex-col items-center justify-center gap-0.5 rounded-[10px]", k === 3 ? "bg-accent text-on-accent" : "bg-surface-2 text-muted")}>
              <span className="text-[16px] leading-none">{e}</span>
              <span className="text-[8px] font-medium">{l}</span>
            </span>
          ))}
        </div>
        <div className="w-full rounded-[10px] border border-border bg-bg px-2.5 py-2 text-[12px] text-muted">Footwork felt smoother today</div>
        <div className="w-full rounded-[10px] bg-accent py-2.5 text-center text-[14px] font-semibold text-on-accent">Save session</div>
      </Mini>
    ),
  },
  {
    kicker: "4 · Moves",
    title: "Look up any move",
    body: "How-tos, cues and common mistakes for every move. Mark moves as Learning or Got it to track what you know.",
    cta: "Next",
    panel: "bg-sun gap-2",
    illo: (
      <>
        <Mini className="flex items-center gap-2 rounded-[12px] px-2.5 py-2.5 text-[13px] text-muted"><Search className="size-4" /> Search moves</Mini>
        <div className="flex gap-1.5">
          {["Toprock", "Footwork", "Freezes", "Power"].map((f, k) => (
            <Pill key={f} className={k === 0 ? "bg-accent text-on-accent" : "bg-surface"}>{f}</Pill>
          ))}
        </div>
        <MoveMini name="Indian step" meta="Toprock · ●○○○○" status="got" />
        <MoveMini name="Six-step" meta="Footwork · ●●○○○" status="learning" />
        <MoveMini name="Baby freeze" meta="Freezes · ●●○○○" status="new" />
      </>
    ),
  },
  {
    kicker: "5 · Streak",
    title: "Show up, keep the fire going",
    body: "Home shows your streak, the days you practised this week and what's next. Open it every time you train.",
    cta: "Let's go",
    panel: "bg-fire-soft gap-3",
    illo: (
      <>
        <div className="flex items-center">
          <div className="flex-1">
            <div className="text-[11px] text-muted">Mon, Mar 9</div>
            <div className="text-[17px] font-bold">Yo, Kiki 👋</div>
          </div>
          <Pill className="bg-fire text-white">🔥 6 day streak</Pill>
        </div>
        <Mini className="p-3">
          <div className="text-[14px] font-bold">Practice days this week</div>
          <div className="mt-2.5 flex justify-between">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, k) => {
              const on = [0, 1, 3, 4].includes(k);
              return (
                <span key={k} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-semibold text-muted">{d}</span>
                  <span className={cx("flex size-8 items-center justify-center rounded-full text-[12px] font-semibold text-muted", on ? "bg-accent" : "bg-surface-2", k === 5 && "ring-2 ring-text")}>
                    {on ? "🔥" : 9 + k}
                  </span>
                </span>
              );
            })}
          </div>
        </Mini>
        <div className="grid grid-cols-3 gap-2">
          {[["4", "this week"], ["3/6", "steps done"], ["9", "moves learned"]].map(([v, l]) => (
            <Mini key={l} className="px-2.5 py-2"><div className="text-[20px] font-bold">{v}</div><div className="text-[10px] text-muted">{l}</div></Mini>
          ))}
        </div>
      </>
    ),
  },
];
