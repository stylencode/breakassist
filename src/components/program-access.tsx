"use client";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { fieldCls } from "@/components/admin-ui";
import { Avatar, Button, Card, cx, ErrorText } from "@/components/ui";
import { useMyDancers } from "@/lib/admin-data";
import { api } from "@/lib/api";

type Tab = "assigned" | "unassigned";

/**
 * Who a program is assigned to: dancers whose assignedProgramIds include it.
 * Built for big classes: two tabs (Assigned / Not assigned), search, a fixed-height scrolling grid,
 * and tick-to-select with one bulk Assign or Remove for the selection.
 */
export function ProgramAccess({ programId, specific }: { programId: string; specific: boolean }) {
  const dancers = useMyDancers();
  const [tab, setTab] = useState<Tab>("assigned");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isAssigned = (d: { assignedProgramIds?: string[] }) => !!d.assignedProgramIds?.includes(programId);
  const assignedCount = dancers.data.filter(isAssigned).length;
  const unassignedCount = dancers.data.length - assignedCount;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return dancers.data
      .filter((d) => (tab === "assigned") === !!d.assignedProgramIds?.includes(programId))
      .filter((d) => !needle || `${d.nickname} ${d.email}`.toLowerCase().includes(needle))
      .sort((a, b) => (a.nickname || a.email || "").localeCompare(b.nickname || b.email || ""));
  }, [dancers.data, tab, q, programId]);

  const shownPicked = list.filter((d) => picked.has(d.uid));
  const allShownPicked = list.length > 0 && shownPicked.length === list.length;

  function switchTab(t: Tab) {
    setTab(t);
    setPicked(new Set());
  }
  function toggle(uid: string) {
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  }
  function toggleAllShown() {
    setPicked(allShownPicked ? new Set() : new Set(list.map((d) => d.uid)));
  }

  async function apply() {
    const ids = shownPicked.map((d) => d.uid);
    if (!ids.length) return;
    setBusy(true);
    setError("");
    try {
      if (tab === "unassigned") await api("/api/coach/assign", { dancerIds: ids, programId, start: false });
      else await api("/api/coach/assign", { dancerIds: ids, programId }, "DELETE");
      setPicked(new Set());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "assigned", label: `Assigned · ${assignedCount}` },
    { key: "unassigned", label: `Not assigned · ${unassignedCount}` },
  ];

  return (
    <Card className="p-5">
      <div className="font-semibold">Assigned dancers</div>
      <p className="mt-1 text-[13px] text-muted">
        {specific
          ? "Only these dancers can see this program. It shows under My assigned programs in their Programs tab."
          : "Visible to everyone once published. Assigned dancers also see it under My assigned programs."}
      </p>
      <ErrorText>{error}</ErrorText>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-[10px] bg-surface-2 p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => switchTab(t.key)}
              className={cx("h-8 rounded-[8px] px-3 text-[13px] font-semibold", tab === t.key ? "bg-surface shadow-sm" : "text-muted")}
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

      {list.length > 0 && (
        <div className="mt-3 flex min-h-9 flex-wrap items-center gap-3 text-[13px]">
          <label className="flex cursor-pointer items-center gap-2 font-semibold">
            <input type="checkbox" checked={allShownPicked} onChange={toggleAllShown} />
            Select all {list.length} shown
          </label>
          {shownPicked.length > 0 && (
            <Button size="sm" variant={tab === "assigned" ? "secondary" : "primary"} loading={busy} onClick={apply}>
              {tab === "assigned" ? `Remove ${shownPicked.length}` : `Assign ${shownPicked.length}`}
            </Button>
          )}
        </div>
      )}

      <div className="mt-2 max-h-[360px] overflow-y-auto rounded-[10px] border border-border">
        {dancers.loading ? (
          <p className="p-3 text-[13px] text-muted">Loading dancers…</p>
        ) : list.length === 0 ? (
          <p className="p-3 text-[13px] text-muted">
            {q
              ? "No one matches."
              : tab === "assigned"
                ? "Nobody assigned yet. Open Not assigned to add dancers."
                : dancers.data.length
                  ? "Everyone is assigned."
                  : "No dancers yet. Invite them from the Dancers page."}
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <label key={d.uid} className="flex cursor-pointer items-center gap-2.5 border-b border-border px-3 py-2 hover:bg-bg">
                <input type="checkbox" checked={picked.has(d.uid)} onChange={() => toggle(d.uid)} />
                <Avatar name={d.nickname || d.email} url={d.avatarUrl} size={24} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{d.nickname || d.email}</span>
                  <span className="block truncate text-[11px] text-muted">{d.email}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
