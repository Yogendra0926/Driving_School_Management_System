"use client";

import Link from "next/link";
import { MapPin, Clock, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";

export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--paper)]">
      <div className="wrap py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Brand subtitle />
            <p className="m-0 max-w-md text-sm text-[var(--muted)]">
              FirstGear Driving School in Pune offers structured dual-control
              car and scooter training, flexible IST scheduling, skill tracking,
              and licence guidance.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[var(--blue)]" /> Pune, India
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--blue)]" /> Morning &amp; evening shifts · IST
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--blue)]" /> Dual-control fleet
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
              Explore
            </h4>
            <ul className="space-y-2 text-sm">
              {PUBLIC_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-medium text-[var(--ink)] hover:text-[var(--blue)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
              Portal
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/login"
                  className="font-medium text-[var(--ink)] hover:text-[var(--blue)]"
                >
                  Student &amp; Staff Login
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="font-medium text-[var(--ink)] hover:text-[var(--blue)]"
                >
                  New Learner Registration
                </Link>
              </li>
              <li>
                <Link
                  href="/forgot-password"
                  className="font-medium text-[var(--ink)] hover:text-[var(--blue)]"
                >
                  Forgot Password
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)]">
          <span>&copy; {new Date().getFullYear()} FirstGear Driving School · Drivora. Pune, India.</span>
          <span>Classroom practice tests and RTO trackers are school records only.</span>
        </div>
      </div>
    </footer>
  );
}
