"use client";

import Link from "next/link";
import { X, LogOut, ArrowUpRight } from "lucide-react";
import { SECTION_ICONS, getSectionHref } from "@/config/navigation";
import { Brand } from "@/components/ui/Brand";
import { Button, Btn } from "@/components/ui/Button";

export function MobileNavigation({
  mode = "public",
  open = false,
  onClose,
  links = [],
  nav = [],
  activeSection = "Dashboard",
  pathname = "/",
  role = "",
  onLogout,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[var(--line)] bg-[var(--paper)] p-5 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Brand href="/" subtitle={mode === "public"} />
          <Btn
            aria-label="Close menu"
            variant="ghost"
            className="!min-h-[36px] !w-[36px] !p-0"
            onClick={onClose}
          >
            <X />
          </Btn>
        </div>

        {mode === "public" ? (
          <div className="flex flex-1 flex-col gap-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[var(--soft)] text-[var(--blue)]"
                      : "text-[var(--ink)] hover:bg-[var(--soft)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="mt-auto space-y-2.5 border-t border-[var(--line)] pt-5">
              <Btn asChild className="w-full">
                <Link href="/login" onClick={onClose}>
                  Login
                </Link>
              </Btn>
              <Button asChild className="w-full">
                <Link href="/register" onClick={onClose}>
                  Register <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto">
            {role && (
              <small className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                {role} workspace
              </small>
            )}
            <nav aria-label="Mobile dashboard navigation" className="space-y-1">
              {nav.map((section) => {
                const Icon = SECTION_ICONS[section];
                const active = section === activeSection;
                return (
                  <Link
                    key={section}
                    href={getSectionHref(section)}
                    onClick={onClose}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[var(--soft)] text-[var(--blue)]"
                        : "text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--blue)]"
                    }`}
                  >
                    {Icon && <Icon className="h-[18px] w-[18px] shrink-0" />}
                    <span>{section}</span>
                  </Link>
                );
              })}
            </nav>
            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="mt-auto flex items-center gap-3 rounded-xl border border-[var(--line)] px-3.5 py-2.5 text-sm font-semibold text-[var(--muted)] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-[18px] w-[18px]" />
                <span>Log out</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
