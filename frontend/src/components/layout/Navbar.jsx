"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";
import { useAppStore } from "@/lib/store";
import { Brand } from "@/components/ui/Brand";
import { Button, Btn } from "@/components/ui/Button";
import { MobileNavigation } from "@/components/layout/MobileNavigation";

export function Navbar() {
  const pathname = usePathname();
  const dark = useAppStore((s) => s.dark);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/90 backdrop-blur-md">
        <div className="wrap flex h-[76px] items-center justify-between gap-4">
          <Brand subtitle />

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            {PUBLIC_NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[var(--soft)] text-[var(--blue)]"
                      : "text-[var(--ink)] hover:bg-[var(--soft)] hover:text-[var(--blue)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Btn
              aria-label="Toggle theme"
              variant="ghost"
              onClick={toggleTheme}
              className="!min-h-[38px] !w-[38px] !p-0"
            >
              {dark ? <Sun /> : <Moon />}
            </Btn>
            <div className="hidden items-center gap-2.5 sm:flex">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--soft)] hover:text-[var(--blue)]"
              >
                Login
              </Link>
              <Button asChild>
                <Link href="/register">
                  Register <ArrowUpRight />
                </Link>
              </Button>
            </div>
            <Btn
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              variant="ghost"
              className="!min-h-[38px] !w-[38px] !p-0 md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X /> : <Menu />}
            </Btn>
          </div>
        </div>
      </header>

      <MobileNavigation
        mode="public"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={PUBLIC_NAV_LINKS}
        pathname={pathname}
      />
    </>
  );
}
