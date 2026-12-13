"use client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { RequireUser } from "@/components/guard";
import { Avatar, Chip, cx } from "@/components/ui";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/programs", label: "Programs" },
  { href: "/admin/moves", label: "Moves" },
  { href: "/admin/dancers", label: "Dancers" },
  { href: "/admin/users", label: "Users & roles", adminOnly: true },
];

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, role } = useAuth();
  const path = usePathname();
  const items = NAV.filter((n) => !n.adminOnly || role === "admin");
  const isActive = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="border-b border-border bg-surface lg:fixed lg:inset-y-0 lg:flex lg:w-[248px] lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-5 pt-5 lg:pt-7">
          <span className="text-[20px] font-extrabold tracking-tight">BreakAssist</span>
          <Chip tone="sun" className="h-6 text-[11px]">{role === "admin" ? "Admin" : "Coach"}</Chip>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-3 lg:mt-4 lg:flex-col lg:overflow-visible">
          {items.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cx("shrink-0 rounded-[8px] px-3 py-2 text-[14px]", isActive(n.href) ? "bg-sun font-semibold" : "text-muted hover:bg-surface-2")}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 px-5 pb-6 lg:mt-auto lg:flex">
          <Avatar name={profile?.nickname} url={profile?.avatarUrl} size={32} />
          <div className="text-[13px]">
            <div className="font-semibold">{profile?.nickname}</div>
            <Link href="/home" className="flex items-center gap-1 text-muted"><ArrowLeft className="size-3" /> Back to app</Link>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-6 lg:ml-[248px] lg:px-10 lg:py-9">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireUser staff>
      <Shell>{children}</Shell>
    </RequireUser>
  );
}
