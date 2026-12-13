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

/** Full-screen branded loading screen, shown while auth and the account load. */
export function Splash({ message }: { message?: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-5 text-center" aria-busy="true">
      <AppMark size={84} className="animate-[splash-pulse_1.6s_ease-in-out_infinite] shadow-[0_18px_40px_-12px_rgba(17,17,17,0.45)]" />
      <div>
        <div className="text-[30px] font-extrabold leading-none tracking-[-0.04em]">BreakAssist</div>
        <p className="mt-2 text-[14px] text-muted">{message ?? "Train. Log. Level up."}</p>
      </div>
      <span className="mt-2 flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 animate-[splash-dot_1.2s_ease-in-out_infinite] rounded-full bg-fire" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </span>
    </main>
  );
}
