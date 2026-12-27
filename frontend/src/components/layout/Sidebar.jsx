"use client";

import { memo } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { SECTION_ICONS, getSectionHref } from "@/config/navigation";
import { Brand } from "@/components/ui/Brand";

export const Sidebar = memo(function Sidebar({
  nav = [],
  activeSection = "Dashboard",
  role = "",
  slim = false,
  onNavigate,
  onLogout,
}) {
  return (
    <aside className={`shell-sidebar ${slim ? "slim-rail" : ""}`}>
      <div className="flex flex-col h-full">
        <div className="mb-1 px-2">
          <Brand href="/" />
        </div>
        {!slim && (
          <small className="mb-4 px-3 text-[11px] font-medium text-[var(--muted)]">
            FirstGear · {role || "Workspace"}
          </small>
        )}
        <nav aria-label="Dashboard navigation" className="flex-1 space-y-1">
          {nav.map((section) => {
            const Icon = SECTION_ICONS[section];
            const isActive = section === activeSection;
            return (
              <Link
                key={section}
                href={getSectionHref(section)}
                aria-label={section}
                title={section}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[var(--soft)] text-[var(--blue)]"
                    : "text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--blue)]"
                } ${slim ? "justify-center px-2" : ""}`}
              >
                {Icon && <Icon className="h-[18px] w-[18px] shrink-0" />}
                {!slim && <span className="truncate">{section}</span>}
              </Link>
            );
          })}
        </nav>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Log out"
            className={`mt-4 flex items-center gap-3 rounded-xl border border-[var(--line)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--muted)] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 dark:hover:text-red-400 ${
              slim ? "justify-center px-2" : ""
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!slim && <span>Log out</span>}
          </button>
        )}
      </div>
    </aside>
  );
});
