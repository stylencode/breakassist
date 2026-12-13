"use client";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { PageHeader, StatCard, Table } from "@/components/admin-ui";
import { Button, Chip, DifficultyChip, Empty, Spinner } from "@/components/ui";
import { useEditablePrograms, useMyDancers } from "@/lib/admin-data";
import { db } from "@/lib/firebase/client";
import { useCollection } from "@/lib/hooks";
import type { Move } from "@/lib/types";

export default function AdminPrograms() {
  const router = useRouter();
  const { user, profile, role } = useAuth();
  const programs = useEditablePrograms();
  const people = useMyDancers();
  const moves = useCollection<Move>("moves", [], "all");
  const [creating, setCreating] = useState(false);

  // Programs made before the Visibility setting have no field yet; mark them visible to everyone
  // so they keep showing in dancers' "All available programs".
  useEffect(() => {
    if (role !== "admin") return;
    programs.data.filter((p) => !p.visibility).forEach((p) => {
      updateDoc(doc(db, "programs", p.id), { visibility: "everyone" }).catch(() => {});
    });
  }, [programs.data, role]);

  async function create() {
    setCreating(true);
    const ref = await addDoc(collection(db, "programs"), {
      title: "Untitled program",
      description: "",
      goal: "",
      coverUrl: null,
      difficulty: "easy",
      durationNumber: 8,
      durationUnit: "weeks",
      published: false,
      visibility: "everyone",
      ownerId: user!.uid,
      ownerName: profile?.nickname ?? "",
      stepCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    router.push(`/admin/programs/${ref.id}`);
  }

  const enrolled = (id: string) => people.data.filter((u) => u.currentProgramId === id).length;
  const list = [...programs.data].sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <PageHeader
        title="Programs"
        subtitle={role === "admin" ? "Create curricula, order steps and publish when ready." : "Your programs. Other coaches' programs stay read-only."}
        actions={<Button onClick={create} loading={creating}><Plus className="size-4" /> New program</Button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard value={programs.data.length} label="programs" />
        <StatCard value={programs.data.reduce((n, p) => n + (p.stepCount ?? 0), 0)} label="steps" />
        <StatCard value={moves.data.length} label="moves" />
        <StatCard value={people.data.filter((u) => u.role === "dancer").length} label="dancers" />
      </div>
      {programs.loading ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty title="No programs yet">Create your first program to start building a curriculum.</Empty>
      ) : (
        <Table head={["Program", "Level", "Duration", "Steps", "Owner", "Enrolled", "Status"]}>
          {list.map((p) => (
            <tr key={p.id} className="cursor-pointer hover:bg-bg" onClick={() => router.push(`/admin/programs/${p.id}`)}>
              <td className="px-4 py-3 font-semibold"><Link href={`/admin/programs/${p.id}`}>{p.title}</Link></td>
              <td className="px-4 py-3"><DifficultyChip difficulty={p.difficulty} /></td>
              <td className="px-4 py-3 text-muted">{p.durationNumber} {p.durationUnit}</td>
              <td className="px-4 py-3 text-muted">{p.stepCount ?? 0}</td>
              <td className="px-4 py-3 text-muted">{p.ownerId === user?.uid ? "You" : p.ownerName}</td>
              <td className="px-4 py-3 text-muted">{enrolled(p.id)}</td>
              <td className="px-4 py-3">{p.published ? <Chip tone="success">Published</Chip> : <Chip>Draft</Chip>}{p.visibility === "specific" && <Chip className="ml-1.5">Specific dancers</Chip>}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
