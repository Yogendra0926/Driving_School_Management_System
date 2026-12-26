"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, Clock, ShieldCheck } from "lucide-react";
import { fetchSchool, submitEnquiry } from "@/services/schoolService";
import { leadFields } from "@/utils/format";
import { show } from "@/utils/modalHelpers";
import { DynamicForm } from "@/components/ui/DynamicForm";
import { LoadingState, ErrorState } from "@/components/ui/EmptyState";

export default function ContactPage() {
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ["school"],
    queryFn: fetchSchool,
  });

  return (
    <section className="py-16">
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <span className="eyebrow">Contact FirstGear</span>
          <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
            Book a trial or ask the office
          </h1>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Submit your enquiry below and our Pune office team will follow up to
            confirm your preferred lesson slot.
          </p>
          <div className="space-y-3 pt-2">
            {[
              { icon: MapPin, title: "Location", text: "FirstGear Driving School · Pune, India" },
              { icon: Clock, title: "Training hours", text: "Morning & evening shifts (IST)" },
              { icon: ShieldCheck, title: "Trial confirmation", text: "Confirmed by the office team after review" },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="panel flex items-start gap-3.5 !p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--blue)]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--ink)]">{title}</h3>
                  <p className="m-0 text-xs text-[var(--muted)]">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          {isLoading ? (
            <LoadingState message="Loading enquiry form…" />
          ) : isError ? (
            <ErrorState
              title="School service offline"
              message="Unable to load course options from the backend. Please retry once the server is running."
              onRetry={refetch}
            />
          ) : (
            <div className="panel">
              <h2 className="mb-5 text-xl font-bold text-[var(--ink)]">
                Send an enquiry
              </h2>
              <DynamicForm
                action={async (payload) => submitEnquiry(payload)}
                fields={[
                  ...leadFields(school?.courses || []),
                  "trial:checkbox:Request a trial lesson",
                ]}
                defaults={{
                  course: school?.courses?.[1]?.id ?? school?.courses?.[0]?.id,
                  trial: true,
                }}
                done={(r) =>
                  show(
                    "Request received",
                    <p className="m-0 text-sm">
                      Enquiry #{r.id} is with the school office. Your time is
                      pending confirmation.
                    </p>,
                  )
                }
                button="Send request"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
