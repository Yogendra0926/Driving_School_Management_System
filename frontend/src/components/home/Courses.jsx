"use client";

import Link from "next/link";
import {
  Bike,
  CarFront,
  ClipboardCheck,
  Route,
  ArrowRight,
  Check,
} from "lucide-react";
import { inr } from "@/utils/format";
import { Button, Btn } from "@/components/ui/Button";
import { ErrorState, LoadingState } from "@/components/ui/EmptyState";

const COURSE_SUMMARIES = [
  "Scooter training & road signs",
  "Home pickup, theory & simulator",
  "Car Learner benefits, paperwork & test-day car",
  "Per lesson for existing licence holders",
];

export function HomeCourses({
  courses = [],
  isLoading = false,
  isError = false,
  onRetry,
  onEnquire,
  showAllLink = false,
}) {
  return (
    <section className="py-16" id="courses">
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Our courses</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
              Choose your starting point
            </h2>
          </div>
          {showAllLink && (
            <Btn asChild>
              <Link href="/courses">
                View all courses <ArrowRight />
              </Link>
            </Btn>
          )}
        </div>

        {isLoading ? (
          <LoadingState message="Loading live course catalog…" />
        ) : isError ? (
          <ErrorState
            title="Could not load courses"
            message="Courses are fetched directly from the FirstGear backend. Start the backend server and try again."
            onRetry={onRetry}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((course, idx) => {
              const Icon =
                [Bike, CarFront, ClipboardCheck, Route][idx] || CarFront;
              const isRefresher = course.name?.startsWith("Refresher");
              const bullets = [
                `${course.credits?.Practical || 0} practical × ${course.minutes} min`,
                course.kind === "Car" ? "Dual-control car" : "Scooter training",
                course.credits?.Theory
                  ? `${course.credits.Theory} theory sessions`
                  : null,
                course.credits?.Simulator
                  ? `${course.credits.Simulator} simulator sessions`
                  : null,
                course.credits?.Assistance
                  ? "Licence forms & test-day car"
                  : null,
              ].filter(Boolean);

              return (
                <article
                  key={course.id}
                  className="panel flex flex-col justify-between gap-5 transition-all hover:-translate-y-0.5 hover:border-[var(--blue)]/40 hover:shadow-md"
                >
                  <div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--soft)] text-[var(--blue)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--ink)]">
                      {course.name}
                    </h3>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                        {inr(course.price)}
                      </span>
                      {isRefresher && (
                        <span className="text-xs text-[var(--muted)]">
                          / lesson
                        </span>
                      )}
                    </div>
                    <p className="m-0 mt-2 text-xs text-[var(--muted)]">
                      {COURSE_SUMMARIES[idx] || "Structured driving program"}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
                      {bullets.map((b) => (
                        <li
                          key={b}
                          className="flex items-center gap-2 text-xs text-[var(--muted)]"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--green)]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button asChild className="w-full">
                      <Link href={`/app/Courses?course=${course.id}`}>
                        Buy Course
                      </Link>
                    </Button>
                    <Btn
                      className="w-full"
                      onClick={() => onEnquire?.(course.id)}
                    >
                      Enquire now <ArrowRight />
                    </Btn>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
