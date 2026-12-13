"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { fieldCls } from "@/components/admin-ui";
import { Chip } from "@/components/ui";
import type { Move } from "@/lib/types";

export function MovePicker({ moves, value, onChange }: { moves: Move[]; value: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const byId = new Map(moves.map((m) => [m.id, m]));
  const results = q
    ? moves.filter((m) => !value.includes(m.id) && m.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
    : [];
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {value.map((id) => (
          <Chip key={id} tone="sun" className="gap-1">
            {byId.get(id)?.name ?? id}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== id))} aria-label="Remove"><X className="size-3.5" /></button>
          </Chip>
        ))}
      </div>
      <div className="relative mt-2">
        <input className={fieldCls} placeholder="Add a move…" value={q} onChange={(e) => setQ(e.target.value)} />
        {results.length > 0 && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-[8px] border border-border bg-surface">
            {results.map((m) => (
              <button
                type="button"
                key={m.id}
                className="flex w-full justify-between px-3 py-2 text-left text-[14px] hover:bg-surface-2"
                onClick={() => { onChange([...value, m.id]); setQ(""); }}
              >
                {m.name} <span className="text-muted">{m.family}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
