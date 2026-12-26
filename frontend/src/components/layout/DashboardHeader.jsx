"use client";

import { useRouter } from "next/navigation";
import { Bell, ChevronRight, Moon, PanelLeft, Search, Sun } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Btn } from "@/components/ui/Button";
import { getSectionHref } from "@/config/navigation";

export function DashboardHeader({
  user,
  activeSection = "Overview",
  live = false,
  unreadCount = 0,
  onToggleSidebar,
  onSearch,
  onOpenProfile,
}) {
  const router = useRouter();
  const dark = useAppStore((s) => s.dark);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  return (
    <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)]/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <Btn
          aria-label="Toggle navigation"
          variant="ghost"
          onClick={onToggleSidebar}
          className="!min-h-[38px] !w-[38px] !p-0"
        >
          <PanelLeft />
        </Btn>
        <div className="hidden items-center gap-2 text-sm text-[var(--muted)] sm:flex">
          <span className="font-semibold text-[var(--ink)]">FirstGear</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span>{activeSection}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Btn aria-label="Search" onClick={onSearch} className="!min-h-[38px]">
          <Search />
          <span className="hidden sm:inline">Search</span>
        </Btn>
        <span
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold md:inline-flex ${
            live
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              live ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
          {live ? "Live" : "Polling"}
        </span>
        <Btn
          aria-label="Toggle theme"
          variant="ghost"
          onClick={toggleTheme}
          className="!min-h-[38px] !w-[38px] !p-0"
        >
          {dark ? <Sun /> : <Moon />}
        </Btn>
        <Btn
          aria-label="Inbox"
          variant="ghost"
          onClick={() => router.push(getSectionHref("Inbox"))}
          className="relative !min-h-[38px] gap-1.5"
        >
          <Bell />
          <span className="text-xs font-bold">{unreadCount}</span>
        </Btn>
        <button
          type="button"
          className="avatar transition-transform hover:scale-105"
          aria-label="My profile"
          onClick={onOpenProfile}
          title={`${user?.name || ""} (${user?.role || ""})`}
        >
          {(user?.name || "U").slice(0, 1).toUpperCase()}
        </button>
      </div>
    </header>
  );
}
