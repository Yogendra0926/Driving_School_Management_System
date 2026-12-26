"use client";

const STEPS = [
  {
    step: "01",
    title: "Request a trial",
    description:
      "Submit your preferred course and time slot online. Our Pune office confirms availability.",
  },
  {
    step: "02",
    title: "Enrol at FirstGear",
    description:
      "Register your learner profile, pick a payment plan, and unlock your practical credits.",
  },
  {
    step: "03",
    title: "Book & track lessons",
    description:
      "Schedule morning or evening sessions in IST and review instructor skill ratings after every drive.",
  },
  {
    step: "04",
    title: "Review test readiness",
    description:
      "Take classroom practice tests, track licence milestones, and prepare for your driving test.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-16" id="how">
      <div className="wrap">
        <span className="eyebrow">How it works</span>
        <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
          From enquiry to the road
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ step, title, description }) => (
            <div key={step} className="panel space-y-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--soft)] text-sm font-extrabold text-[var(--blue)]">
                {step}
              </span>
              <h3 className="text-lg font-bold text-[var(--ink)]">{title}</h3>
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
