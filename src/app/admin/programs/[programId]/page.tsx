"use client";
import {
  addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { ArrowDown, ArrowRight, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Field, fieldCls, PageHeader } from "@/components/admin-ui";
import { MovePicker } from "@/components/move-picker";
import { AssignedPeople, VisibilitySwitch } from "@/components/visibility-picker";
import { Button, Card, Chip, cx, Empty, ErrorText, Spinner } from "@/components/ui";
import { useEditablePrograms } from "@/lib/admin-data";
import { usePublishedPrograms, useSteps } from "@/lib/data";
import { db, storage } from "@/lib/firebase/client";
import { formatDay, useCollection, useDoc } from "@/lib/hooks";
import {
  DIFFICULTIES, DIFFICULTY_LABEL, DURATION_UNITS, FOCUS_LABEL, FOCUSES, UNLOCK_RULE_LABEL,
  type Move, type Program, type Step, type UnlockRule,
} from "@/lib/types";

export default function ProgramEditor() {
  const { programId } = useParams<{ programId: string }>();
  const router = useRouter();
  const { user, role } = useAuth();
  const program = useDoc<Program>(`programs/${programId}`);
  const steps = useSteps(programId);
  const moves = useCollection<Move>("moves", [], "all");
  const [draft, setDraft] = useState<Program | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [openStep, setOpenStep] = useState<string | null>(null);

  useEffect(() => {
    if (program.data && (!draft || draft.id !== program.data.id)) setDraft(program.data);
  }, [program.data, draft]);

  if (program.loading || !draft) return program.loading ? <Spinner /> : <Empty title="Program not found" />;
  const p = program.data!;
  const canEdit = role === "admin" || p.ownerId === user?.uid;
  const dirty = JSON.stringify(stripMeta(draft)) !== JSON.stringify(stripMeta(p));

  async function save(extra: Partial<Program> = {}) {
    setSaving(true);
    setError("");
    try {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = { ...draft!, ...extra };
      await updateDoc(doc(db, "programs", p.id), {
        ...rest,
        visibility: rest.visibility ?? "everyone",
        visibleTo: rest.visibleTo ?? [],
        stepCount: steps.data.length,
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadCover(file: File) {
    setSaving(true);
    try {
      const r = ref(storage, `content/programs/${p.id}/cover-${Date.now()}`);
      await uploadBytes(r, file, { contentType: file.type });
      const url = await getDownloadURL(r);
      await updateDoc(doc(db, "programs", p.id), { coverUrl: url, updatedAt: serverTimestamp() });
      setDraft((d) => d && { ...d, coverUrl: url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function addStep() {
    const order = (steps.data.at(-1)?.order ?? 0) + 1;
    const r = await addDoc(collection(db, `programs/${p.id}/steps`), {
      name: `Step ${order}`,
      description: "",
      order,
      week: order,
      focus: "toprock",
      difficulty: p.difficulty,
      practiceCountRequired: 3,
      moveIds: [],
      unlockRule: "sessions",
      unlocksProgramId: null,
      unlocksStepId: null,
      crossProgramUnlock: false,
    });
    await updateDoc(doc(db, "programs", p.id), { stepCount: steps.data.length + 1, updatedAt: serverTimestamp() });
    setOpenStep(r.id);
  }

  async function move(idx: number, dir: -1 | 1) {
    const list = [...steps.data];
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    [list[idx], list[j]] = [list[j], list[idx]];
    const batch = writeBatch(db);
    list.forEach((s, i) => batch.update(doc(db, `programs/${p.id}/steps/${s.id}`), { order: i + 1 }));
    await batch.commit();
  }

  async function removeProgram() {
    if (!confirm(`Delete ${p.title}? Dancers' progress records for it stay but the program disappears.`)) return;
    const batch = writeBatch(db);
    steps.data.forEach((s) => batch.delete(doc(db, `programs/${p.id}/steps/${s.id}`)));
    batch.delete(doc(db, "programs", p.id));
    await batch.commit();
    router.push("/admin/programs");
  }

  const set = <K extends keyof Program>(k: K, v: Program[K]) => setDraft((d) => d && { ...d, [k]: v });

  return (
    <>
      <PageHeader
        title={p.title}
        subtitle={<><Link href="/admin/programs">Programs</Link> / {p.title}{p.updatedAt ? ` · last edited ${formatDay(p.updatedAt)}` : ""}</>}
        actions={canEdit && (
          <>
            <Link href={`/programs/${p.id}`}><Button variant="secondary">Preview</Button></Link>
            {p.published ? (
              <Button variant="secondary" onClick={() => save({ published: false })} loading={saving}>Unpublish</Button>
            ) : null}
            <Button onClick={() => save({ published: true })} loading={saving} disabled={!steps.data.length}>
              {p.published ? (dirty ? "Publish changes" : "Published") : "Publish"}
            </Button>
          </>
        )}
      />
      {!canEdit && <p className="mb-4 rounded-[10px] bg-surface-2 px-4 py-3 text-[13px] text-muted">This program belongs to {p.ownerName}. Only they or an admin can edit it.</p>}
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <Card className="h-fit p-5">
          <div className="font-semibold">Details</div>
          <label className={cx("mt-4 flex h-[140px] items-center justify-center overflow-hidden rounded-[10px] bg-surface-2 text-[13px] text-muted", canEdit && "cursor-pointer")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {draft.coverUrl ? <img src={draft.coverUrl} alt="" className="size-full object-cover" /> : "Add cover image"}
            {canEdit && <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />}
          </label>
          <fieldset disabled={!canEdit} className="mt-4 flex flex-col gap-3">
            <Field label="Title"><input className={fieldCls} value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Goal"><input className={fieldCls} value={draft.goal} onChange={(e) => set("goal", e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Difficulty">
                <select className={fieldCls} value={draft.difficulty} onChange={(e) => set("difficulty", e.target.value as Program["difficulty"])}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>)}
                </select>
              </Field>
              <Field label="Duration">
                <div className="flex gap-1">
                  <input type="number" min={1} className={cx(fieldCls, "w-12 shrink-0 px-2")} value={draft.durationNumber} onChange={(e) => set("durationNumber", Number(e.target.value))} />
                  <select className={cx(fieldCls, "min-w-0")} value={draft.durationUnit} onChange={(e) => set("durationUnit", e.target.value as Program["durationUnit"])}>
                    {DURATION_UNITS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </Field>
            </div>
            <Field label="Description"><textarea rows={4} className={fieldCls} value={draft.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <VisibilitySwitch
              visibility={draft.visibility ?? "everyone"}
              assignedCount={(draft.visibleTo ?? []).length}
              onChange={(visibility) => set("visibility", visibility)}
              disabled={!canEdit}
            />
            {canEdit && (
              <div className="flex items-center justify-between pt-1">
                <Button size="sm" onClick={() => save()} loading={saving} disabled={!dirty}>Save details</Button>
                <Button size="sm" variant="danger" type="button" onClick={removeProgram}>Delete program</Button>
              </div>
            )}
          </fieldset>
        </Card>

        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="font-semibold">Steps</div>
            {canEdit && <Button variant="secondary" size="sm" onClick={addStep}><Plus className="size-4" /> Add step</Button>}
          </div>
          {steps.data.length === 0 ? (
            <Empty title="No steps yet">Add the first step of this curriculum.</Empty>
          ) : (
            <div className="flex flex-col gap-2">
              {steps.data.map((s, i) => (
                <StepEditor
                  key={s.id}
                  program={p}
                  step={s}
                  index={i}
                  count={steps.data.length}
                  siblings={steps.data}
                  moves={moves.data}
                  open={openStep === s.id}
                  canEdit={canEdit}
                  onToggle={() => setOpenStep(openStep === s.id ? null : s.id)}
                  onMove={(d) => move(i, d)}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
      <div className="mt-5">
        <AssignedPeople
          visibleTo={draft.visibleTo ?? []}
          onChange={(ids) => set("visibleTo", ids)}
          disabled={!canEdit}
          dirty={dirty}
          saving={saving}
          onSave={() => save()}
        />
      </div>
    </>
  );
}

const stripMeta = (p: Program) => {
  const { updatedAt: _u, createdAt: _c, stepCount: _s, ...rest } = p;
  return rest;
};

function StepEditor({
  program, step, index, count, siblings, moves, open, canEdit, onToggle, onMove,
}: {
  program: Program; step: Step; index: number; count: number; siblings: Step[]; moves: Move[];
  open: boolean; canEdit: boolean; onToggle: () => void; onMove: (d: -1 | 1) => void;
}) {
  const [s, setS] = useState(step);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setS(step), [step]);

  const editable = useEditablePrograms();
  const published = usePublishedPrograms();
  const programs = useMemo(() => {
    const m = new Map<string, Program>();
    [...editable.data, ...published.data].forEach((x) => m.set(x.id, x));
    return [...m.values()].sort((a, b) => a.title.localeCompare(b.title));
  }, [editable.data, published.data]);
  const targetProgramId = s.unlocksProgramId || program.id;
  const targetSteps = useSteps(targetProgramId !== program.id ? targetProgramId : null);
  const targetList = targetProgramId === program.id ? siblings.filter((x) => x.id !== step.id) : targetSteps.data;

  const nameOfTarget = () => {
    if (!step.unlocksStepId) {
      const next = siblings.find((x) => x.order > step.order);
      return next ? next.name : "—";
    }
    if (!step.unlocksProgramId || step.unlocksProgramId === program.id) return siblings.find((x) => x.id === step.unlocksStepId)?.name ?? "?";
    const prog = programs.find((x) => x.id === step.unlocksProgramId);
    const target = targetSteps.data.find((x) => x.id === step.unlocksStepId);
    return `${prog?.title ?? "Another program"} · ${target?.name ?? "step"}${step.crossProgramUnlock ? "" : " (not marked)"}`;
  };

  async function save() {
    if (s.unlocksProgramId && s.unlocksProgramId !== program.id && !s.crossProgramUnlock) {
      return setError("Tick \"Allow cross-program unlock\" to point at another program.");
    }
    setSaving(true);
    setError("");
    try {
      const { id: _id, programId: _p, ...rest } = s;
      await updateDoc(doc(db, `programs/${program.id}/steps/${step.id}`), {
        ...rest,
        practiceCountRequired: Math.max(1, Number(rest.practiceCountRequired) || 1),
        week: Number(rest.week) || 1,
        unlocksProgramId: rest.unlocksStepId ? rest.unlocksProgramId || null : null,
      });
      onToggle();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`Delete step "${step.name}"?`)) return;
    await deleteDoc(doc(db, `programs/${program.id}/steps/${step.id}`));
    const batch = writeBatch(db);
    siblings.filter((x) => x.id !== step.id).forEach((x, i) => batch.update(doc(db, `programs/${program.id}/steps/${x.id}`), { order: i + 1 }));
    batch.update(doc(db, "programs", program.id), { stepCount: count - 1, updatedAt: serverTimestamp() });
    await batch.commit();
  }

  const set = <K extends keyof Step>(k: K, v: Step[K]) => setS((x) => ({ ...x, [k]: v }));

  return (
    <div className={cx("rounded-[10px] bg-surface-2", open && "border-[1.5px] border-text")}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        {canEdit && (
          <div className="flex flex-col">
            <button disabled={index === 0} onClick={() => onMove(-1)} className="text-muted disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
            <button disabled={index === count - 1} onClick={() => onMove(1)} className="text-muted disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
          </div>
        )}
        <span className={cx("flex size-7 items-center justify-center rounded-[6px] text-[13px] font-semibold", open ? "bg-accent text-white" : "bg-surface")}>{step.order}</span>
        <button className="min-w-0 flex-1 truncate text-left text-[14px] font-semibold" onClick={onToggle}>{step.name}</button>
        <Chip tone="sun" className="h-6 text-[11px]">{FOCUS_LABEL[step.focus]}</Chip>
        <span className="hidden text-[12px] text-muted sm:inline">{step.practiceCountRequired} sessions</span>
        <span className="hidden items-center gap-1 text-[12px] text-muted md:flex"><ArrowRight className="size-3" /> {nameOfTarget()}</span>
      </div>
      {open && (
        <fieldset disabled={!canEdit} className="grid gap-3 border-t border-border px-3 pb-3 pt-3 md:grid-cols-3 [&_input]:bg-surface [&_select]:bg-surface">
          <Field label="Name" className="md:col-span-2"><input className={fieldCls} value={s.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Week"><input type="number" min={1} className={fieldCls} value={s.week} onChange={(e) => set("week", Number(e.target.value))} /></Field>
          <Field label="Practice plan" className="md:col-span-3"><input className={fieldCls} placeholder="3x per side · 2 times per session" value={s.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <Field label="Focus">
            <select className={fieldCls} value={s.focus} onChange={(e) => set("focus", e.target.value as Step["focus"])}>
              {FOCUSES.map((f) => <option key={f} value={f}>{FOCUS_LABEL[f]}</option>)}
            </select>
          </Field>
          <Field label="Difficulty">
            <select className={fieldCls} value={s.difficulty} onChange={(e) => set("difficulty", e.target.value as Step["difficulty"])}>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>)}
            </select>
          </Field>
          <Field label="Sessions required"><input type="number" min={1} className={fieldCls} value={s.practiceCountRequired} onChange={(e) => set("practiceCountRequired", Number(e.target.value))} /></Field>
          <Field label="Moves" className="md:col-span-3"><MovePicker moves={moves} value={s.moveIds ?? []} onChange={(v) => set("moveIds", v)} /></Field>
          <Field label="Completes when">
            <select className={fieldCls} value={s.unlockRule} onChange={(e) => set("unlockRule", e.target.value as UnlockRule)}>
              {(Object.keys(UNLOCK_RULE_LABEL) as UnlockRule[]).map((r) => <option key={r} value={r}>{UNLOCK_RULE_LABEL[r]}</option>)}
            </select>
          </Field>
          <Field label="Unlocks program">
            <select className={fieldCls} value={targetProgramId} onChange={(e) => setS((x) => ({ ...x, unlocksProgramId: e.target.value === program.id ? null : e.target.value, unlocksStepId: null }))}>
              {programs.map((x) => <option key={x.id} value={x.id}>{x.id === program.id ? "This program" : x.title}</option>)}
            </select>
          </Field>
          <Field label="Unlocks step">
            <select className={fieldCls} value={s.unlocksStepId ?? ""} onChange={(e) => set("unlocksStepId", e.target.value || null)}>
              <option value="">{targetProgramId === program.id ? "Next step (default)" : "Pick a step"}</option>
              {targetList.map((x) => <option key={x.id} value={x.id}>{x.order}. {x.name}</option>)}
            </select>
          </Field>
          {targetProgramId !== program.id && (
            <label className="flex items-center gap-2 text-[13px] md:col-span-3">
              <input type="checkbox" checked={!!s.crossProgramUnlock} onChange={(e) => set("crossProgramUnlock", e.target.checked)} />
              Allow cross-program unlock (finishing this step opens a step in another program)
            </label>
          )}
          <div className="flex items-center justify-between md:col-span-3">
            <div className="flex gap-2">
              <Button size="sm" onClick={save} loading={saving}>Save step</Button>
              <Button size="sm" variant="ghost" type="button" onClick={onToggle}>Close</Button>
            </div>
            <Button size="sm" variant="danger" type="button" onClick={remove}><Trash2 className="size-4" /> Delete</Button>
          </div>
          <ErrorText>{error}</ErrorText>
        </fieldset>
      )}
    </div>
  );
}
