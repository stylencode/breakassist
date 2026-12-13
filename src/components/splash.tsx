import { cx } from "@/components/ui";

/** The app mark: "BA" on black with the orange dot, same as the app icon. */
export function AppMark({ size = 72, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cx("relative inline-flex items-center justify-center bg-accent font-extrabold text-on-accent", className)}
      style={{ width: size, height: size, borderRadius: size * 0.28, fontSize: size * 0.42, letterSpacing: -size * 0.02 }}
      aria-hidden
    >
      BA
      <span
        className="absolute rounded-full bg-fire"
        style={{ right: size * 0.2, bottom: size * 0.24, width: size * 0.09, height: size * 0.09 }}
      />
    </span>
  );
}

/** Full-screen branded loading screen, shown while auth and the account load. Dark, over the cypher artwork. */
export function Splash({ message }: { message?: string }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-end overflow-hidden bg-[#070707] px-5 pb-[max(72px,env(safe-area-inset-bottom))] text-center text-white" aria-busy="true">
      <picture className="absolute inset-0" aria-hidden>
        <source media="(min-aspect-ratio: 1/1)" srcSet="/images/cypher-dark.jpg" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/cypher-dark-tall.jpg" alt="" className="size-full object-cover object-[50%_35%]" />
      </picture>
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" aria-hidden />
      <div className="relative flex flex-col items-center gap-5">
        <AppMark size={84} className="animate-[splash-pulse_1.6s_ease-in-out_infinite] shadow-[0_18px_50px_-10px_rgba(255,95,0,0.55)] ring-1 ring-white/15" />
        <div>
          <div className="text-[34px] font-extrabold leading-none tracking-[-0.04em]">BreakAssist</div>
          <p className="mt-2 text-[14px] text-white/70">{message ?? "Train. Log. Level up."}</p>
        </div>
        <span className="mt-1 flex gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 animate-[splash-dot_1.2s_ease-in-out_infinite] rounded-full bg-fire" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </span>
      </div>
    </main>
  );
}
