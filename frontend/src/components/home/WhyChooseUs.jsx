"use client";

import {
  CheckCircle2,
  FileText,
  Gauge,
  MapPinned,
  UserCheck,
} from "lucide-react";

const REASONS = [
  {
    icon: UserCheck,
    title: "Woman instructor option",
    description:
      "Learners can request a female instructor during registration, availability search, and lesson booking.",
  },
  {
    icon: Gauge,
    title: "Skill-by-skill progress tracking",
    description:
      "Instructors log structured ratings and next-step notes after each completed practical lesson.",
  },
  {
    icon: MapPinned,
    title: "Pickup coordination & map",
    description:
      "Car courses include home pickup tracking with OpenStreetMap location preview inside the portal.",
  },
  {
    icon: FileText,
    title: "Licence & document checklist",
    description:
      "Upload identity, photo, address, and signature documents securely and follow each RTO milestone.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="border-y border-[var(--line)] bg-[var(--bg)] py-16">
      <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <span className="eyebrow">Why choose FirstGear</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
            Built around confident, safe driving habits
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            Every workflow in the FirstGear portal connects learners, parents,
            instructors, and the Pune office around a single live schedule and
            training record.
          </p>
          <ul className="mt-6 space-y-2.5 text-sm font-medium text-[var(--ink)]">
            {[
              "Transparent course fees before GST",
              "Classroom practice & mock exams built in",
              "Instant lesson notifications and inbox history",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--green)]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {REASONS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="panel space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--blue)]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[var(--ink)]">{title}</h3>
              <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
