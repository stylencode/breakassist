"use client";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { fieldCls } from "@/components/admin-ui";
import { Avatar, Button, Card, cx } from "@/components/ui";
import { useMyDancers } from "@/lib/admin-data";
import type { ProgramVisibility } from "@/lib/types";

/** Everyone / Selected people switch. Lives in the program's Details card. */
export function VisibilitySwitch({
  visibility, assignedCount, onChange, disabled,
}: {
  visibility: ProgramVisibility;
  assignedCount: number;
  onChange: (visibility: ProgramVisibility) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-muted">Who can see it</span>
      <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-surface-2 p-1">
        {(["everyone", "selected"] as const).map((v) => (
          <button
            key={v}
            type="button"
            disabled={disabled}
            onClick={() => onChange(v)}
            className={cx("h-9 rounded-[8px] text-[13px] font-semibold", visibility === v ? "bg-surface shadow-sm" : "text-muted")}
          >
            {v === "everyone" ? "Everyone" : "Assigned only"}
          </button>
        ))}
      </div>
      <p className="text-[12px] text-muted">
        {visibility === "everyone"
          ? "Every dancer finds it under All available programs once it's published."
          : `Only the ${assignedCount === 1 ? "person" : `${assignedCount} people`} assigned below (plus admins and the owner) can see it.`}
      </p>
    </div>
  );
}

type Filter = "assigned" | "unassigned" | "all";

/**
 * The people a program is assigned to (Program.visibleTo). Built for big classes: the list scrolls
 * inside a fixed height, filters to Assigned / Not assigned, and has bulk add/remove for what's shown.
 * Admins pick from every user; coaches from their own dancers.
 */
export function AssignedPeople({
  visibleTo, onChange, disabled, dirty, saving, onSave,
}: {
  visibleTo: string[];
  onChange: (visibleTo: string[]) => void;
  disabled?: boolean;
  dirty?: boolean;
  saving?: boolean;
  onSave?: () => void;
}) {
  const people = useMyDancers();
  const [q, setQ] = useState("");
  const chosen = useMemo(() => new Set(visibleTo), [visibleTo]);
  const [filter, setFilter] = useState<Filter>(visibleTo.length ? "assigned" : "unassigned");

  const known = useMemo(() => new Set(people.data.map((u) => u.uid)), [people.data]);
  const assignedCount = visibleTo.length;
  const unassignedCount = people.data.filter((u) => !chosen.has(u.uid)).length;
  // Assigned ids we can't list (e.g. a coach looking at someone else's dancer) still count.
  const hidden = visibleTo.filter((id) => !known.has(id)).length;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return people.data
      .filter((u) => filter === "all" || (filter === "assigned") === chosen.has(u.uid))
      .filter((u) => !needle || `${u.nickname} ${u.email}`.toLowerCase().includes(needle))
      .sort((a, b) => (a.nickname ?? "").localeCompare(b.nickname ?? ""));
  }, [people.data, q, filter, chosen]);

  const toggle = (uid: string) => onChange(chosen.has(uid) ? visibleTo.filter((x) => x !== uid) : [...visibleTo, uid]);
  const shownIds = list.map((u) => u.uid);
  const addShown = () => onChange([...new Set([...visibleTo, ...shownIds])]);
  const removeShown = () => onChange(visibleTo.filter((id) => !shownIds.includes(id)));
  const anyShownUnassigned = list.some((u) => !chosen.has(u.uid));
  const anyShownAssigned = list.some((u) => chosen.has(u.uid));

  const tabs: { key: Filter; label: string }[] = [
    { key: "assigned", label: `Assigned · ${assignedCount}` },
    { key: "unassigned", label: `Not assigned · ${unassignedCount}` },
    { key: "all", label: "Everyone" },
  ];

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-semibold">Assigned dancers</div>
          <p className="text-[12px] text-muted">
            They see this program under My assigned programs. {hidden > 0 && `${hidden} more assigned by others aren't listed here.`}
          </p>
        </div>
        {onSave && !disabled && (
          <Button size="sm" onClick={onSave} loading={saving} disabled={!dirty}>Save assignments</Button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-[10px] bg-surface-2 p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={cx("h-8 rounded-[8px] px-3 text-[13px] font-semibold", filter === t.key ? "bg-surface shadow-sm" : "text-muted")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input className={cx(fieldCls, "pl-9")} placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {!disabled && list.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px]">
          <span className="text-muted">{list.length} shown</span>
          {anyShownUnassigned && <button type="button" className="font-semibold underline" onClick={addShown}>Assign all shown</button>}
          {anyShownAssigned && <button type="button" className="font-semibold underline" onClick={removeShown}>Unassign all shown</button>}
        </div>
      )}

      <div className="mt-3 max-h-[360px] overflow-y-auto rounded-[10px] border border-border">
        {people.loading ? (
          <p className="p-3 text-[13px] text-muted">Loading people…</p>
        ) : list.length === 0 ? (
          <p className="p-3 text-[13px] text-muted">
            {q ? "No one matches." : filter === "assigned" ? "No one assigned yet. Switch to Not assigned to add people." : people.data.length ? "Everyone is assigned." : "No one to pick yet. Invite dancers from the Dancers page."}
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3">
            {list.map((u) => (
              <label key={u.uid} className={cx("flex items-center gap-2.5 border-b border-border px-3 py-2", disabled ? "" : "cursor-pointer hover:bg-bg")}>
                <input type="checkbox" checked={chosen.has(u.uid)} onChange={() => toggle(u.uid)} disabled={disabled} />
                <Avatar name={u.nickname} url={u.avatarUrl} size={24} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{u.nickname}</span>
                  <span className="block truncate text-[11px] text-muted">{u.email}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
