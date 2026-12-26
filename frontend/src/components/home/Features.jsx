"use client";

import {
  ShieldCheck,
  CalendarCheck,
  Route,
  GraduationCap,
} from "lucide-react";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Dual-control cars",
    subtitle: "Practise safely with a trained instructor",
  },
  {
    icon: CalendarCheck,
    title: "Flexible scheduling",
    subtitle: "Book and reschedule lessons in IST",
  },
  {
    icon: Route,
    title: "Home pickup",
    subtitle: "Included with car training courses",
  },
  {
    icon: GraduationCap,
    title: "Personal coaching",
    subtitle: "Track skill ratings after every drive",
  },
];

export function Features() {
  return (
    <section className="border-b border-[var(--line)] bg-[var(--paper)] py-10">
      <div className="wrap grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, subtitle }) => (
          <div key={title} className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--soft)] text-[var(--blue)]">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[var(--ink)]">{title}</h3>
              <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                {subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
