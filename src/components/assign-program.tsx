"use client";
import { useMemo, useState } from "react";
import { Button, ErrorText } from "@/components/ui";
import { fieldCls } from "@/components/admin-ui";
import { useEditablePrograms } from "@/lib/admin-data";
import { usePublishedPrograms } from "@/lib/data";
import { api } from "@/lib/api";
import type { Program } from "@/lib/types";

export function AssignProgram({ dancerId, currentProgramId, onDone }: { dancerId: string; currentProgramId?: string | null; onDone?: () => void }) {
  const own = useEditablePrograms();
  const pub = usePublishedPrograms();
  const programs = useMemo(() => {
    const m = new Map<string, Program>();
    [...pub.data, ...own.data].forEach((p) => m.set(p.id, p));
    return [...m.values()].sort((a, b) => a.title.localeCompare(b.title));
  }, [own.data, pub.data]);
  const [programId, setProgramId] = useState(currentProgramId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function assign() {
    if (!programId) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/coach/assign", { dancerId, programId });
      onDone?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <select className={fieldCls} value={programId} onChange={(e) => setProgramId(e.target.value)}>
          <option value="">Pick a program</option>
          {programs.map((p) => <option key={p.id} value={p.id}>{p.title}{p.published ? "" : " (draft)"}</option>)}
        </select>
        <Button onClick={assign} loading={busy} disabled={!programId}>Assign</Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
