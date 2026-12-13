"use client";
import { BookOpen, House, List, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const TABS = [
  { href: "/home", label: "Home", Icon: House },
  { href: "/programs", label: "Programs", Icon: List },
  { href: "/moves", label: "Moves", Icon: BookOpen },
  { href: "/profile", label: "Profile", Icon: User },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface">
      <div className="mx-auto flex h-[64px] max-w-[560px]">
        {TABS.map(({ href, label, Icon }) => {
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} className={cx("flex flex-1 flex-col items-center justify-center gap-1 text-[12px]", active ? "font-semibold text-text" : "text-muted")}>
              <Icon className="size-6" strokeWidth={active ? 2.2 : 1.6} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Pages that show the tab bar. Detail pages hide it to make room for their own actions. */
export const TAB_ROOTS = TABS.map((t) => t.href);
