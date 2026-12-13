"use client";
import type { ReactNode } from "react";
import { cx } from "@/components/ui";

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[30px] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-[12px] border border-border bg-surface px-5 py-4">
      <div className="text-[28px] font-bold leading-tight">{value}</div>
      <div className="text-[13px] text-muted">{label}</div>
    </div>
  );
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cx("overflow-x-auto rounded-[12px] border border-border bg-surface", className)}>
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead className="bg-surface-2 text-[12px] text-muted">
          <tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      <span className="text-[12px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

export const fieldCls = "w-full rounded-[8px] bg-surface-2 px-3 py-2.5 text-[14px] outline-none focus:ring-1 focus:ring-text";

export function Banner({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-sun px-4 py-3 text-[13px] text-info">
      <span>{children}</span>
      {action}
    </div>
  );
}
