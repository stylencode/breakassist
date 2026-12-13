"use client";
import { useMemo, useState } from "react";
import { Button, Card, ErrorText } from "@/components/ui";
import { fieldCls } from "@/components/admin-ui";
import { useMyDancers } from "@/lib/admin-data";
import { api } from "@/lib/api";

/** Who a program is shared with: dancers whose assignedProgramIds include it. */
export function ProgramAccess({ programId, specific }: { programId: string; specific: boolean }) {
  const dancers = useMyDancers();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const withAccess = dancers.data.filter((d) => d.assignedProgramIds?.includes(programId));
  const others = useMemo(
    () => dancers.data
      .filter((d) => !d.assignedProgramIds?.includes(programId))
      .filter((d) => !q || `${d.nickname} ${d.email}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (a.nickname ?? "").localeCompare(b.nickname ?? "")),
    [dancers.data, programId, q],
  );

  async function change(dancerId: string, add: boolean) {
    setBusy(dancerId);
    setError("");
    try {
      await api("/api/coach/assign", { dancerId, programId, start: false }, add ? "POST" : "DELETE");
      if (add) setQ("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="h-fit p-5">
      <div className="font-semibold">Assigned dancers</div>
      <p className="mt-1 text-[13px] text-muted">
        {specific
          ? "Only these dancers can see this program. It shows under My assigned programs in their Programs tab."
          : "Visible to everyone once published. Assigned dancers also see it under My assigned programs."}
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="mt-3 flex flex-col gap-2">
        {withAccess.length === 0 && <p className="text-[14px] text-muted">Nobody assigned yet.</p>}
        {withAccess.map((d) => (
          <div key={d.uid} className="flex items-center gap-3 rounded-[10px] bg-surface-2 px-3 py-2">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{d.nickname || d.email}</div>
              <div className="truncate text-[12px] text-muted">{d.email}</div>
            </div>
            <Button size="sm" variant="secondary" loading={busy === d.uid} onClick={() => change(d.uid, false)}>Remove</Button>
          </div>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a dancer to add" className={`${fieldCls} mt-4`} />
      {q && (
        <div className="mt-2 flex max-h-[240px] flex-col gap-1 overflow-y-auto">
          {others.length === 0 && <p className="text-[13px] text-muted">No matches.</p>}
          {others.slice(0, 20).map((d) => (
            <div key={d.uid} className="flex items-center gap-3 px-1 py-1.5">
              <div className="min-w-0 flex-1 truncate text-[14px]">{d.nickname || d.email} <span className="text-muted">{d.email}</span></div>
              <Button size="sm" loading={busy === d.uid} onClick={() => change(d.uid, true)}>Add</Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
