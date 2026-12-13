"use client";
import clsx from "clsx";
import Link from "next/link";
import { Check, ChevronLeft, Loader2, Lock } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { DIFFICULTY_LABEL, FOCUS_LABEL, type Difficulty, type Focus } from "@/lib/types";

export const cx = clsx;

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed rounded-[var(--radius-control)] cursor-pointer",
        size === "lg" && "h-[49px] px-5 text-[17px]",
        size === "md" && "h-11 px-4 text-[15px]",
        size === "sm" && "h-9 px-3 text-sm",
        variant === "primary" && "bg-accent text-on-accent hover:bg-black/85",
        variant === "secondary" && "bg-surface-2 text-text hover:bg-border",
        variant === "outline" && "bg-surface text-text border border-border hover:bg-surface-2",
        variant === "ghost" && "bg-transparent text-text hover:bg-surface-2",
        variant === "danger" && "bg-transparent text-danger hover:bg-fire-soft",
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant = "primary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex h-[49px] items-center justify-center gap-2 rounded-[var(--radius-control)] px-5 text-[17px] font-semibold",
        variant === "primary" && "bg-accent text-on-accent",
        variant === "secondary" && "bg-surface-2 text-text",
        variant === "ghost" && "text-text",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={cx(
        "h-[50px] w-full rounded-[var(--radius-control)] border border-border bg-surface px-4 text-[16px] outline-none placeholder:text-muted focus:border-text",
        className,
      )}
    />
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...rest}
      className={cx("w-full rounded-[var(--radius-control)] bg-surface-2 p-4 text-[16px] outline-none placeholder:text-muted focus:ring-1 focus:ring-text", className)}
    />
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cx("rounded-[var(--radius-card)] border border-border bg-surface", className)}>
      {children}
    </div>
  );
}

type Tone = "sun" | "fire" | "success" | "neutral" | "dark" | "outline";
export function Chip({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex h-7 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold",
        tone === "sun" && "bg-sun text-info",
        tone === "fire" && "bg-fire-soft text-fire-text",
        tone === "success" && "bg-success-soft text-success",
        tone === "neutral" && "bg-surface-2 text-muted",
        tone === "dark" && "bg-accent text-on-accent",
        tone === "outline" && "border border-border bg-surface text-text",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function DifficultyChip({ difficulty }: { difficulty: Difficulty }) {
  const tone: Tone = difficulty === "easy" ? "success" : "fire";
  return <Chip tone={tone}>{DIFFICULTY_LABEL[difficulty] ?? difficulty}</Chip>;
}

export function FocusChip({ focus }: { focus: Focus }) {
  return <Chip tone="sun">{FOCUS_LABEL[focus] ?? focus}</Chip>;
}

/** Five dots for move difficulty 1–5. */
export function Dots({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="inline-flex gap-[3px]" aria-label={`Difficulty ${value} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cx("size-[6px] rounded-full", i < value ? "bg-fire" : "bg-border")} />
      ))}
    </span>
  );
}

export function Ring({ value, max, size = 88, label = "sessions" }: { value: number; max: number; size?: number; label?: string }) {
  const stroke = size * 0.11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-fire)"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold leading-none">
          {Math.min(value, max)}/{max}
        </span>
        <span className="text-[11px] text-muted">{label}</span>
      </div>
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx("h-2 w-full rounded-full bg-track", className)}>
      <div className="h-2 rounded-full bg-fire" style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }} />
    </div>
  );
}

export function BackButton({ href, onClick, className }: { href?: string; onClick?: () => void; className?: string }) {
  const cls = cx("flex size-10 items-center justify-center rounded-[var(--radius-control)] bg-surface border border-border", className);
  return href ? (
    <Link href={href} className={cls} aria-label="Back">
      <ChevronLeft className="size-5" />
    </Link>
  ) : (
    <button onClick={onClick ?? (() => history.back())} className={cls} aria-label="Back">
      <ChevronLeft className="size-5" />
    </button>
  );
}

export type StepState = "completed" | "current" | "open" | "locked";
/** Numbered step row used in Home, Program detail and coach views. */
export function StepRow({
  order, title, subtitle, state, href, compact,
}: { order: number; title: string; subtitle: string; state: StepState; href?: string; compact?: boolean }) {
  const body = (
    <div
      className={cx(
        "flex items-center gap-4 rounded-[var(--radius-card)] border bg-surface",
        compact ? "p-3" : "p-4",
        state === "current" ? "border-[1.5px] border-text bg-surface-2" : "border-border",
      )}
    >
      <div
        className={cx(
          "flex size-10 shrink-0 items-center justify-center rounded-[10px] text-[17px] font-semibold",
          state === "completed" && "bg-success-soft text-success",
          state === "current" && "bg-accent text-on-accent",
          state === "open" && "bg-surface-2 text-text",
          state === "locked" && "bg-surface-2 text-muted",
        )}
      >
        {order}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cx("truncate text-[17px] font-semibold", state === "locked" && "text-muted")}>{title}</div>
        <div className="truncate text-[13px] text-muted">{subtitle}</div>
      </div>
      {state === "completed" && (
        <span className="flex size-6 items-center justify-center rounded-full border-2 border-success text-success">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
      {state === "locked" && <Lock className="size-5 text-muted" />}
      {(state === "current" || state === "open") && <span className="text-xl leading-none">›</span>}
    </div>
  );
  return href && state !== "locked" ? <Link href={href}>{body}</Link> : body;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cx("flex justify-center py-16", className)}>
      <Loader2 className="size-6 animate-spin text-muted" />
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-border p-6 text-center">
      <div className="font-semibold">{title}</div>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Avatar({ name, url, size = 40, className }: { name?: string; url?: string | null; size?: number; className?: string }) {
  const initials = (name ?? "?").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={cx("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <div
      className={cx("flex shrink-0 items-center justify-center rounded-full bg-sun font-semibold text-text", className)}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials}
    </div>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="text-sm text-danger">{children}</p>;
}
