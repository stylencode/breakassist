"use client";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Banner, PageHeader, Table } from "@/components/admin-ui";
import { Button, Chip, cx, Dots, ErrorText, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useCollection } from "@/lib/hooks";
import { MOVE_FAMILIES, type Move } from "@/lib/types";
import { mediaKind } from "@/lib/youtube";

export default function AdminMoves() {
  const router = useRouter();
  const { role } = useAuth();
  const moves = useCollection<Move>("moves", [], "all");
  const [family, setFamily] = useState<string | null>(null);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [q, setQ] = useState("");
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    moves.data.forEach((m) => c.set(m.family, (c.get(m.family) ?? 0) + 1));
    return c;
  }, [moves.data]);
  const flagged = moves.data.filter((m) => m.reviewNote).length;
  const withMedia = moves.data.filter((m) => m.thumbnailUrl).length;
  const fam = (f: string) => { const i = (MOVE_FAMILIES as readonly string[]).indexOf(f); return i < 0 ? 99 : i; };
  const list = moves.data
    .filter((m) => !family || m.family === family)
    .filter((m) => !flaggedOnly || m.reviewNote)
    .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => fam(a.family) - fam(b.family) || a.difficulty - b.difficulty || a.name.localeCompare(b.name));

  async function importCsv(file: File) {
    setImporting(true);
    setError("");
    try {
      const csv = await file.text();
      const res = await api<{ imported: number; created: number; updated: number; errors: string[] }>("/api/admin/moves/import", { csv });
      setNotice(`Imported ${res.imported} moves from ${file.name}: ${res.created} new, ${res.updated} updated.${res.errors.length ? ` ${res.errors.length} rows had problems.` : ""}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <PageHeader
        title="Moves"
        subtitle="The move library every program step pulls from."
        actions={
          <>
            {role === "admin" && (
              <>
                <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={importing}>Import CSV</Button>
                <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0])} />
              </>
            )}
            <Button onClick={() => router.push("/admin/moves/new")}><Plus className="size-4" /> New move</Button>
          </>
        }
      />
      <ErrorText>{error}</ErrorText>
      {(notice || moves.data.length > 0) && (
        <Banner action={flagged > 0 && <button className="font-semibold text-text" onClick={() => setFlaggedOnly(!flaggedOnly)}>{flaggedOnly ? "Show all" : "Show flagged"}</button>}>
          {notice || `${moves.data.length} moves · ${flagged} flagged for review · ${withMedia} have a GIF or image`}
        </Banner>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FamilyChip active={!family} onClick={() => setFamily(null)}>All {moves.data.length}</FamilyChip>
        {[...counts.keys()].sort((a, b) => fam(a) - fam(b)).map((f) => (
          <FamilyChip key={f} active={family === f} onClick={() => setFamily(f)}>{f} {counts.get(f)}</FamilyChip>
        ))}
        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-9 rounded-[8px] border border-border bg-surface pl-9 pr-3 text-[14px] outline-none" />
        </div>
      </div>
      {moves.loading ? (
        <Spinner />
      ) : moves.data.length === 0 ? (
        <Banner>No moves yet. {role === "admin" ? "Import moves-researched.csv, or run npm run seed:moves." : "Ask an admin to import the move library."}</Banner>
      ) : (
        <>
          <Table head={["Move", "Family", "Difficulty", "Curriculum level", "Media", "Status", "Review"]}>
            {list.map((m) => (
              <tr key={m.id} className="cursor-pointer hover:bg-bg" onClick={() => router.push(`/admin/moves/${m.id}`)}>
                <td className="px-4 py-2.5">
                  <Link href={`/admin/moves/${m.id}`} className="flex items-center gap-3 font-semibold">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.thumbnailUrl ? <img src={m.thumbnailUrl} alt="" loading="lazy" className="h-6 w-9 rounded object-cover" /> : <span className="h-6 w-9 rounded bg-surface-2" />}
                    {m.name}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-muted">{m.family}</td>
                <td className="px-4 py-2.5"><Dots value={m.difficulty} /></td>
                <td className="px-4 py-2.5 text-muted">{m.curriculumLevel}</td>
                <td className="px-4 py-2.5">{m.thumbnailUrl ? <Chip className="h-6 text-[11px]">{mediaKind(m.thumbnailUrl)}</Chip> : <span className="text-danger">Missing</span>}</td>
                <td className="px-4 py-2.5">{m.status === "published" ? <Chip tone="success" className="h-6 text-[11px]">Published</Chip> : <Chip tone="sun" className="h-6 text-[11px]">Draft</Chip>}</td>
                <td className="px-4 py-2.5">{m.reviewNote ? <Chip tone="fire" className="h-6 text-[11px]" >Needs review</Chip> : "—"}</td>
              </tr>
            ))}
          </Table>
          <p className="mt-3 text-[13px] text-muted">Showing {list.length} of {moves.data.length}</p>
        </>
      )}
    </>
  );
}

function FamilyChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cx("h-8 rounded-full border px-3 text-[13px] font-semibold", active ? "border-accent bg-accent text-on-accent" : "border-border bg-surface")}>
      {children}
    </button>
  );
}
