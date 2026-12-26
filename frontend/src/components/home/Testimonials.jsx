"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Btn } from "@/components/ui/Button";

const FAQS = [
  {
    q: "How do I confirm a trial lesson?",
    a: "Submit the trial request from the Home, Courses, or Contact page. The school office reviews your request and confirms the exact time.",
  },
  {
    q: "Where can I see my progress and feedback?",
    a: "Sign in to your student or parent portal to view completed lessons, skill ratings, driving coach reports, and mock test results.",
  },
  {
    q: "Is the classroom practice test an official exam?",
    a: "No. Practice tests and mock exams in the portal are classroom preparation tools only, and RTO stages are school records.",
  },
  {
    q: "Can I pay in two instalments?",
    a: "Yes. After registration, the course checkout supports full payment or a 50% upfront split with the remaining balance payable later.",
  },
];

export function Testimonials({ instructors = [], isDemo = false }) {
  return (
    <section className="border-t border-[var(--line)] bg-[var(--paper)] py-16" id="faq">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="eyebrow">Instructors &amp; FAQs</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)]">
            Before your first drive
          </h2>
          <p className="mt-3 text-sm text-[var(--muted)]">
            Clear answers about trials, progress tracking, practice exams, and
            enrolment at FirstGear Pune.
          </p>
          {instructors.length > 0 && (
            <div className="mt-6 space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  Meet your instructors
                </h3>
                {isDemo && (
                  <small className="text-[11px] font-medium text-[var(--muted)]">
                    Demo profiles
                  </small>
                )}
              </div>
              <div className="space-y-2">
                {instructors.slice(0, 3).map((inst) => (
                  <div
                    key={inst.name}
                    className="flex items-center justify-between rounded-xl bg-[var(--paper)] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--ink)]">
                        {inst.name}
                      </div>
                      <div className="text-[var(--muted)]">
                        {inst.skills?.join(" · ")}
                      </div>
                    </div>
                    <span className="font-medium text-[var(--blue)]">
                      {inst.shift?.join(":00 – ")}:00
                    </span>
                  </div>
                ))}
              </div>
              <Btn asChild className="w-full">
                <Link href="/instructors">
                  View all instructors <ArrowRight />
                </Link>
              </Btn>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-6">
            {FAQS.map((item) => (
              <details key={item.q} className="group border-0 py-5">
                <summary className="list-none flex items-center justify-between gap-4 text-sm font-bold text-[var(--ink)]">
                  <span>{item.q}</span>
                  <span className="text-lg font-normal text-[var(--blue)] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="m-0 mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
