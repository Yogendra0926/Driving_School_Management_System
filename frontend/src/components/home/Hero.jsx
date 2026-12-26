"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Button, Btn } from "@/components/ui/Button";

export function Hero({ schoolData, isError, onBookTrial }) {
  return (
    <section className="hero relative overflow-hidden border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="wrap relative grid items-center gap-8 lg:min-h-[580px] lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 py-14 lg:col-span-6 lg:py-20"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--paper)] px-3.5 py-1.5 text-xs font-semibold text-[var(--blue)] shadow-xs">
            <MapPin className="h-3.5 w-3.5" />
            FirstGear Driving School · Pune
          </div>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.05em] text-[var(--ink)] sm:text-5xl lg:text-[62px]">
            Your Journey
            <br />
            From First Gear
            <br />
            to <em className="text-[var(--blue)] not-italic">First Licence.</em>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            Learn at your pace with personal coaching, dual-control cars,
            flexible IST lesson times, and complete licence support in Pune.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              disabled={!schoolData}
              onClick={onBookTrial}
              className="!min-h-[48px] !rounded-xl !px-6 !text-sm"
            >
              Book a Trial Lesson <ArrowRight />
            </Button>
            <Btn
              asChild
              className="!min-h-[48px] !rounded-xl !px-6 !text-sm"
            >
              <Link href="/courses">Explore Courses</Link>
            </Btn>
          </div>
          {isError && (
            <p role="alert" className="mt-5 max-w-md text-xs">
              School service offline. Start the backend server or reload to retry.
            </p>
          )}
        </motion.div>

        <div className="relative h-[300px] sm:h-[400px] lg:col-span-6 lg:h-[520px]">
          <img
            src="/images/drive.svg"
            alt="Blue learner car on a hillside road"
            className="h-full w-full rounded-t-3xl object-cover object-center lg:rounded-3xl lg:shadow-xl dark:brightness-75"
          />
        </div>
      </div>
    </section>
  );
}
