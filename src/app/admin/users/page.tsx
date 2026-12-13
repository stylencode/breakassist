"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Banner, PageHeader, Table } from "@/components/admin-ui";
import { Chip, cx, Spinner } from "@/components/ui";
import { useMyDancers } from "@/lib/admin-data";
import { api } from "@/lib/api";
import { formatDay } from "@/lib/hooks";
import { ROLES, type Role } from "@/lib/types";

const ROLE_TONE = { admin: "sun", coach: "sun", dancer: "neutral" } as const;
const PROVIDER: Record<string, string> = { "google.com": "Google", password: "Email" };

export default function UsersPage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const users = useMyDancers();
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (role !== "admin") return <p className="text-muted">Only admins can manage users.</p>;
  const byId = new Map(users.data.map((u) => [u.uid, u]));
  const list = users.data
    .filter((u) => !q || `${u.nickname} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => ROLES.indexOf(b.role) - ROLES.indexOf(a.role) || a.nickname.localeCompare(b.nickname));

  async function changeRole(uid: string, next: Role) {
    setSaving(uid);
    setError("");
    try {
      await api("/api/admin/users/role", { uid, role: next });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <>
      <PageHeader title="Users & roles" subtitle="Admins manage everything. Coaches manage their own programs and see their dancers." />
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="h-10 w-full rounded-[10px] border border-border bg-surface pl-9 pr-3 text-[14px] outline-none" />
      </div>
      {error && <p className="mb-3 text-sm text-danger">{error}</p>}
      {users.loading ? <Spinner /> : (
        <Table head={["Name", "Email", "Sign-in", "Role", "Coach", "Joined"]}>
          {list.map((u) => (
            <tr key={u.uid} className="hover:bg-bg">
              <td className="cursor-pointer px-4 py-3 font-semibold" onClick={() => router.push(`/admin/dancers/${u.uid}`)}>{u.nickname}</td>
              <td className="px-4 py-3 text-muted">{u.email}</td>
              <td className="px-4 py-3 text-muted">{PROVIDER[u.signInProvider ?? ""] ?? "Email"}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Chip tone={ROLE_TONE[u.role]} className="h-6 text-[11px] capitalize">{u.role}</Chip>
                  <select
                    aria-label={`Role for ${u.nickname}`}
                    value={u.role}
                    disabled={saving === u.uid || u.uid === user?.uid}
                    onChange={(e) => changeRole(u.uid, e.target.value as Role)}
                    className={cx("rounded-[6px] border border-border bg-surface px-1.5 py-1 text-[12px]", u.uid === user?.uid && "opacity-40")}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </td>
              <td className="px-4 py-3 text-muted">{u.coachId ? byId.get(u.coachId)?.nickname ?? u.coachName ?? "—" : u.role === "dancer" ? "Unassigned" : "—"}</td>
              <td className="px-4 py-3 text-muted">{formatDay(u.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <div className="mt-4">
        <Banner>To add a coach: ask them to create an account, then set their role to Coach here. First admins come from the ADMIN_EMAILS setting.</Banner>
      </div>
    </>
  );
}
