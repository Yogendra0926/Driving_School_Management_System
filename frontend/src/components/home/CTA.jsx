"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button, Btn } from "@/components/ui/Button";

export function CTA({ onContact, disableContact = false }) {
  return (
    <section className="py-16">
      <div className="wrap">
        <div className="relative overflow-hidden rounded-3xl bg-[#102a6b] px-8 py-14 text-white sm:px-14">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-200">
              Start driving with confidence
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl">
              Ready to book your first lesson in Pune?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:text-base">
              Register your learner account in two quick steps, pick your
              course, and manage lessons, feedback, and licence progress from
              one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                className="!bg-white !text-[#102a6b] hover:!bg-blue-50"
              >
                <Link href="/register">
                  Create learner account <ArrowRight />
                </Link>
              </Button>
              {onContact ? (
                <Btn
                  disabled={disableContact}
                  onClick={onContact}
                  className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  Contact the office
                </Btn>
              ) : (
                <Btn
                  asChild
                  className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  <Link href="/contact">Contact the office</Link>
                </Btn>
              )}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-20 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl"
          />
        </div>
      </div>
    </section>
  );
}
