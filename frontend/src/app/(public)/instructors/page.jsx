"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, GraduationCap, ArrowRight } from "lucide-react";
import { fetchSchool } from "@/services/schoolService";
import { Button } from "@/components/ui/Button";
import { ErrorState, LoadingState, EmptyState } from "@/components/ui/EmptyState";

export default function InstructorsPage() {
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ["school"],
    queryFn: fetchSchool,
  });

  const instructors = school?.instructors || [];

  return (
    <section className="py-16">
      <div className="wrap space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Our Team</span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
              Meet your instructors
            </h1>
            <p className="m-0 mt-2 text-sm text-[var(--muted)]">
              {school?.demo ? "Illustrative demo profiles · " : ""}
              Morning and evening shifts · IST
            </p>
          </div>
          <Button asChild>
            <Link href="/contact">
              Request a trial lesson <ArrowRight />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <LoadingState message="Loading instructor profiles…" />
        ) : isError ? (
          <ErrorState
            title="Could not load instructors"
            message="Instructor profiles are loaded from the FirstGear backend service."
            onRetry={refetch}
          />
        ) : !instructors.length ? (
          <EmptyState
            title="No instructor profiles available"
            message="Check back once the school office publishes active shifts."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((inst) => (
              <article key={inst.name} className="panel space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--soft)] text-base font-extrabold text-[var(--blue)]">
                    {inst.name?.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--ink)]">
                      {inst.name}
                    </h2>
                    <small className="text-[var(--muted)]">
                      FirstGear Instructor
                    </small>
                  </div>
                </div>
                <div className="space-y-2 border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-[var(--blue)]" />
                    <span>{inst.skills?.join(" · ") || "Car & Scooter"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[var(--blue)]" />
                    <span>{inst.shift?.join(":00 – ")}:00 IST</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
