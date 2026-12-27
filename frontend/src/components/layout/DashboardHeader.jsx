"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  FlaskConical,
  History,
  KeyRound,
  LogOut,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Sun,
  UserCog,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { run } from "@/services/api";
import { Btn } from "@/components/ui/Button";
import { getSectionHref } from "@/config/navigation";

export function DashboardHeader({
  user,
  activeSection = "Dashboard",
  live = false,
  unreadCount = 0,
  notices = [],
  demo = false,
  onToggleSidebar,
  onSearch,
  onOpenEditProfile,
  onOpenChangePassword,
  onLogout,
}) {
  const router = useRouter();
  const dark = useAppStore((s) => s.dark);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const bellRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const recentNotices = [...notices].reverse().slice(0, 8);
  const isOwner = user?.role === "Owner";
  const isStaff = ["Owner", "Office"].includes(user?.role);

  return (
    <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)]/95 px-4 backdrop-blur-md sm:px-6">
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
          <span className="font-medium text-[var(--ink)]">{activeSection}</span>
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
          title={live ? "Real-time updates active" : "Polling for updates"}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              live ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
          {live ? "Live" : "Sync"}
        </span>

        <Btn
          aria-label="Toggle theme"
          variant="ghost"
          onClick={toggleTheme}
          className="!min-h-[38px] !w-[38px] !p-0"
        >
          {dark ? <Sun /> : <Moon />}
        </Btn>

        {/* Notification Bell Popover */}
        <div className="relative" ref={bellRef}>
          <Btn
            aria-label="Inbox"
            aria-expanded={bellOpen}
            variant="ghost"
            onClick={() => {
              setBellOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative !min-h-[38px] gap-1.5"
          >
            <Bell />
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--blue)] px-1.5 text-[11px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </Btn>

          {bellOpen && (
            <div
              className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-3 shadow-xl z-50"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 mb-2">
                <span className="text-sm font-semibold text-[var(--ink)]">
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen(false);
                    router.push(getSectionHref("Inbox"));
                  }}
                  className="text-xs font-semibold text-[var(--blue)] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="max-h-72 space-y-1.5 overflow-y-auto">
                {!recentNotices.length ? (
                  <p className="py-6 text-center text-xs text-[var(--muted)] m-0">
                    You are all caught up.
                  </p>
                ) : (
                  recentNotices.map((n) => (
                    <div
                      key={n.id}
                      className={`flex items-start justify-between gap-2 rounded-xl p-2.5 text-xs ${
                        n.seen
                          ? "bg-transparent text-[var(--muted)]"
                          : "bg-[var(--soft)] text-[var(--ink)] font-medium"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="m-0 leading-snug">{n.message}</p>
                        <small className="text-[10px] text-[var(--muted)]">
                          {n.created?.slice(0, 16).replace("T", " ")}
                        </small>
                      </div>
                      {!n.seen && (
                        <button
                          type="button"
                          onClick={() => run("seen", { id: n.id })}
                          title="Mark as read"
                          className="shrink-0 rounded-lg p-1 text-[var(--blue)] hover:bg-[var(--paper)]"
                        >
                          <CheckCheck size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            className="avatar transition-transform hover:scale-105"
            aria-label="My profile"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((v) => !v);
              setBellOpen(false);
            }}
            title={`${user?.name || ""} (${user?.role || ""})`}
          >
            {(user?.name || "U").slice(0, 1).toUpperCase()}
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-2 shadow-xl z-50"
              role="menu"
              aria-label="Account menu"
            >
              <div className="border-b border-[var(--line)] px-3 py-2 mb-1">
                <p className="m-0 truncate text-sm font-semibold text-[var(--ink)]">
                  {user?.name}
                </p>
                <p className="m-0 truncate text-xs text-[var(--muted)]">
                  {user?.email} · {user?.role}
                </p>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenEditProfile?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--ink)] hover:bg-[var(--soft)]"
              >
                <UserCog size={15} className="text-[var(--muted)]" />
                Edit profile
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenChangePassword?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--ink)] hover:bg-[var(--soft)]"
              >
                <KeyRound size={15} className="text-[var(--muted)]" />
                Change password
              </button>

              {isOwner && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push(getSectionHref("Settings"));
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--ink)] hover:bg-[var(--soft)]"
                >
                  <Settings size={15} className="text-[var(--muted)]" />
                  School settings
                </button>
              )}

              {isStaff && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push(getSectionHref("History"));
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--ink)] hover:bg-[var(--soft)]"
                >
                  <History size={15} className="text-[var(--muted)]" />
                  Activity history
                </button>
              )}

              {demo && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push(getSectionHref("Demo Center"));
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-[var(--soft)]"
                >
                  <FlaskConical size={15} />
                  Demo Center
                </button>
              )}

              <div className="my-1 border-t border-[var(--line)]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <LogOut size={15} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
