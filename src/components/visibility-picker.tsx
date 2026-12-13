"use client";
import { useMemo, useState } from "react";
import { fieldCls } from "@/components/admin-ui";
import { Avatar, cx } from "@/components/ui";
import { useMyDancers } from "@/lib/admin-data";
import type { ProgramVisibility } from "@/lib/types";

/**
 * Who can find a published program: everyone, or only the people picked here.
 * Admins pick from every user; coaches from their own dancers.
 */
export function VisibilityPicker({
  visibility, visibleTo, onChange, disabled,
}: {
  visibility: ProgramVisibility;
  visibleTo: string[];
  onChange: (visibility: ProgramVisibility, visibleTo: string[]) => void;
  disabled?: boolean;
}) {
  const people = useMyDancers();
  const [q, setQ] = useState("");
  const chosen = useMemo(() => new Set(visibleTo), [visibleTo]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...people.data]
      .filter((u) => !needle || `${u.nickname} ${u.email}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(chosen.has(b.uid)) - Number(chosen.has(a.uid)) || (a.nickname ?? "").localeCompare(b.nickname ?? ""));
  }, [people.data, q, chosen]);

  const toggle = (uid: string) =>
    onChange("selected", chosen.has(uid) ? visibleTo.filter((x) => x !== uid) : [...visibleTo, uid]);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-muted">Who can see it</span>
      <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-surface-2 p-1">
        {(["everyone", "selected"] as const).map((v) => (
          <button
            key={v}
            type="button"
            disabled={disabled}
            onClick={() => onChange(v, visibleTo)}
            className={cx("h-9 rounded-[8px] text-[13px] font-semibold", visibility === v ? "bg-surface shadow-sm" : "text-muted")}
          >
            {v === "everyone" ? "Everyone" : "Selected people"}
          </button>
        ))}
      </div>
      {visibility === "everyone" ? (
        <p className="text-[12px] text-muted">
          Every signed-in dancer finds it under All available programs once it&apos;s published. People you assign it to
          {visibleTo.length ? ` (${visibleTo.length} so far)` : ""} also see it under My assigned programs.
        </p>
      ) : (
        <>
          <p className="text-[12px] text-muted">
            Only the {visibleTo.length === 1 ? "person" : `${visibleTo.length} people`} ticked below (plus admins and the owner) can see it,
            under My assigned programs. Assigning the program to someone ticks them here.
          </p>
          <input className={fieldCls} placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} disabled={disabled} />
          <div className="max-h-[240px] overflow-y-auto rounded-[10px] border border-border">
            {people.loading ? (
              <p className="p-3 text-[13px] text-muted">Loading people…</p>
            ) : list.length === 0 ? (
              <p className="p-3 text-[13px] text-muted">{q ? "No one matches." : "No one to pick yet. Invite dancers from the Dancers page."}</p>
            ) : (
              list.map((u) => (
                <label key={u.uid} className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-bg">
                  <input type="checkbox" checked={chosen.has(u.uid)} onChange={() => toggle(u.uid)} disabled={disabled} />
                  <Avatar name={u.nickname} url={u.avatarUrl} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{u.nickname}</span>
                    <span className="block truncate text-[12px] text-muted">{u.email}</span>
                  </span>
                </label>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
