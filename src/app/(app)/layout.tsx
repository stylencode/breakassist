"use client";
import { usePathname } from "next/navigation";
import { RequireUser } from "@/components/guard";
import { TAB_ROOTS, TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const showTabs = TAB_ROOTS.includes(path);
  return (
    <RequireUser>
      <div className={showTabs ? "pb-[96px]" : ""}>
        <div className="mx-auto max-w-[560px]">{children}</div>
      </div>
      {showTabs && <TabBar />}
    </RequireUser>
  );
}
