import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Clock, GraduationCap } from "lucide-react";
import { Button, Btn } from "@/components/ui/Button";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { HowItWorks } from "@/components/home/HowItWorks";

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
        <div className="wrap grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="eyebrow">About FirstGear</span>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl">
              Practical driver training built for Pune roads
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--muted)]">
              FirstGear Driving School combines dual-control training vehicles,
              morning and evening IST shifts, structured skill assessments, and
              clear licence milestone tracking inside the Drivora portal.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/courses">
                  Explore courses <ArrowRight />
                </Link>
              </Button>
              <Btn asChild>
                <Link href="/contact">Book a trial</Link>
              </Btn>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
            {[
              { icon: MapPin, title: "Pune, India", desc: "Local pickup & training coverage" },
              { icon: ShieldCheck, title: "Dual-control fleet", desc: "Safety-first instruction" },
              { icon: Clock, title: "Flexible IST shifts", desc: "Morning & evening batches" },
              { icon: GraduationCap, title: "Tracked progress", desc: "Skill ratings & mock exams" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="panel space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--blue)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-[var(--ink)]">{title}</h3>
                <p className="m-0 text-xs text-[var(--muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <WhyChooseUs />
      <HowItWorks />
    </>
  );
}
