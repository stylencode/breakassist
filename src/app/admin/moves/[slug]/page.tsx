"use client";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Field, fieldCls, PageHeader } from "@/components/admin-ui";
import { Button, Card, cx, Empty, ErrorText, Spinner } from "@/components/ui";
import { db, storage } from "@/lib/firebase/client";
import { useDoc } from "@/lib/hooks";
import { MOVE_FAMILIES, type Move } from "@/lib/types";

const LIST_FIELDS = [
  ["otherNames", "Other names"],
  ["howToSteps", "How-to steps"],
  ["cues", "Cues"],
  ["commonMistakes", "Common mistakes"],
  ["drills", "Drills"],
  ["prerequisites", "Learn first (move slugs or names)"],
  ["leadsInto", "Leads into (move slugs or names)"],
  ["relatedMoves", "Related moves"],
  ["variations", "Variations"],
  ["sources", "Sources"],
] as const;

const EMPTY: Omit<Move, "id"> = {
  slug: "", name: "", otherNames: [], family: "Toprock", difficulty: 1, curriculumLevel: "", status: "draft",
  description: "", prerequisites: [], leadsInto: [], relatedMoves: [], variations: [], creditedTo: "", sources: [],
  clipUrl: "", thumbnailUrl: "", thumbnailCredit: "", howToSteps: [], cues: [], commonMistakes: [], safety: "",
  drills: [], history: "", reviewNote: "",
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function MoveEditor() {
  const { slug } = useParams<{ slug: string }>();
  const isNew = slug === "new";
  const router = useRouter();
  const { user, role } = useAuth();
  const move = useDoc<Move>(isNew ? null : `moves/${slug}`);
  const [m, setM] = useState<Omit<Move, "id"> | null>(isNew ? { ...EMPTY } : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isNew && move.data && !m) setM(move.data);
  }, [isNew, move.data, m]);

  if (!isNew && move.loading) return <Spinner />;
  if (!m) return <Empty title="Move not found" />;
  const canEdit = isNew || role === "admin" || (move.data?.ownerId && move.data.ownerId === user?.uid);
  const set = <K extends keyof Move>(k: K, v: Move[K]) => { setSaved(false); setM((x) => x && { ...x, [k]: v }); };

  async function save() {
    const id = isNew ? slugify(m!.slug || m!.name) : slug;
    if (!m!.name.trim() || !id) return setError("Give the move a name.");
    setSaving(true);
    setError("");
    try {
      const ref_ = doc(db, "moves", id);
      if (isNew && (await getDoc(ref_)).exists()) throw new Error(`A move with the slug "${id}" already exists.`);
      const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = m as Move;
      await setDoc(ref_, {
        ...rest,
        slug: id,
        difficulty: Math.min(5, Math.max(1, Number(rest.difficulty) || 1)),
        ownerId: isNew ? user!.uid : (move.data?.ownerId ?? null),
        updatedAt: serverTimestamp(),
        ...(isNew ? { createdAt: serverTimestamp() } : {}),
      }, { merge: true });
      setSaved(true);
      if (isNew) router.replace(`/admin/moves/${id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadThumb(file: File) {
    setSaving(true);
    try {
      const id = isNew ? slugify(m!.slug || m!.name) || "new" : slug;
      const r = ref(storage, `content/moves/${id}/thumb-${Date.now()}.${file.name.split(".").pop()}`);
      await uploadBytes(r, file, { contentType: file.type });
      set("thumbnailUrl", await getDownloadURL(r));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`Delete ${m!.name}? Steps that use it will skip it.`)) return;
    await deleteDoc(doc(db, "moves", slug));
    router.push("/admin/moves");
  }

  return (
    <>
      <PageHeader
        title={isNew ? "New move" : m.name}
        subtitle={<><Link href="/admin/moves">Moves</Link> / {isNew ? "New" : m.name}</>}
        actions={canEdit && (
          <>
            {!isNew && <Link href={`/moves/${slug}`}><Button variant="secondary">Preview</Button></Link>}
            <Button onClick={save} loading={saving}>{saved ? "Saved" : "Save"}</Button>
          </>
        )}
      />
      {!canEdit && <p className="mb-4 rounded-[10px] bg-surface-2 px-4 py-3 text-[13px] text-muted">Only an admin or the coach who added this move can edit it.</p>}
      {m.reviewNote && <div className="mb-4 rounded-[10px] bg-fire-soft px-4 py-3 text-[13px] text-fire-text"><b>Review note:</b> {m.reviewNote}</div>}
      <ErrorText>{error}</ErrorText>
      <fieldset disabled={!canEdit} className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card className="grid gap-3 p-5 md:grid-cols-2">
          <Field label="Name"><input className={fieldCls} value={m.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Slug (URL id)">
            <input className={fieldCls} value={isNew ? m.slug || slugify(m.name) : slug} disabled={!isNew} onChange={(e) => set("slug", slugify(e.target.value))} />
          </Field>
          <Field label="Family">
            <select className={fieldCls} value={m.family} onChange={(e) => set("family", e.target.value)}>
              {[...new Set([...MOVE_FAMILIES, m.family])].map((f) => <option key={f}>{f}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Difficulty (1–5)"><input type="number" min={1} max={5} className={fieldCls} value={m.difficulty} onChange={(e) => set("difficulty", Number(e.target.value))} /></Field>
            <Field label="Status">
              <select className={fieldCls} value={m.status} onChange={(e) => set("status", e.target.value as Move["status"])}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </Field>
          </div>
          <Field label="Curriculum level"><input className={fieldCls} value={m.curriculumLevel} onChange={(e) => set("curriculumLevel", e.target.value)} /></Field>
          <Field label="Credited to"><input className={fieldCls} value={m.creditedTo} onChange={(e) => set("creditedTo", e.target.value)} /></Field>
          <Field label="Description" className="md:col-span-2"><textarea rows={3} className={fieldCls} value={m.description} onChange={(e) => set("description", e.target.value)} /></Field>
          {LIST_FIELDS.map(([k, label]) => (
            <Field key={k} label={`${label} · one per line`}>
              <textarea rows={3} className={fieldCls} value={(m[k] as string[]).join("\n")} onChange={(e) => set(k, e.target.value.split("\n").map((x) => x.trimStart()).filter((x, i, a) => x || i === a.length - 1))} />
            </Field>
          ))}
          <Field label="Safety" className="md:col-span-2"><textarea rows={2} className={fieldCls} value={m.safety} onChange={(e) => set("safety", e.target.value)} /></Field>
          <Field label="History" className="md:col-span-2"><textarea rows={3} className={fieldCls} value={m.history} onChange={(e) => set("history", e.target.value)} /></Field>
          <Field label="Review note (staff only)" className="md:col-span-2"><textarea rows={2} className={fieldCls} value={m.reviewNote} onChange={(e) => set("reviewNote", e.target.value)} /></Field>
        </Card>
        <Card className="flex h-fit flex-col gap-3 p-5">
          <div className="font-semibold">Media</div>
          <label className={cx("flex h-[180px] items-center justify-center overflow-hidden rounded-[10px] bg-surface-2 text-[13px] text-muted", canEdit && "cursor-pointer")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {m.thumbnailUrl ? <img src={m.thumbnailUrl} alt="" className="size-full object-cover" /> : "Upload image or GIF"}
            {canEdit && <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadThumb(e.target.files[0])} />}
          </label>
          <Field label="Image URL"><input className={fieldCls} value={m.thumbnailUrl} onChange={(e) => set("thumbnailUrl", e.target.value)} /></Field>
          <Field label="Image credit"><input className={fieldCls} value={m.thumbnailCredit} onChange={(e) => set("thumbnailCredit", e.target.value)} /></Field>
          <Field label="Tutorial clip (YouTube link)"><input className={fieldCls} value={m.clipUrl} onChange={(e) => set("clipUrl", e.target.value)} /></Field>
          {!isNew && canEdit && <Button variant="danger" size="sm" type="button" onClick={remove} className="mt-2">Delete move</Button>}
        </Card>
      </fieldset>
    </>
  );
}
