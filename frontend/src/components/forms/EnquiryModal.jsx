"use client";

import { submitEnquiry } from "@/services/schoolService";
import { leadFields } from "@/utils/format";
import { form, show } from "@/utils/modalHelpers";

export function openEnquiryModal({ courses = [], courseId, trial = true }) {
  form(
    trial ? "Book a trial lesson" : "Course enquiry",
    async (payload) => submitEnquiry(payload),
    leadFields(courses),
    { course: courseId ?? courses?.[1]?.id ?? courses?.[0]?.id, trial },
    (result) =>
      show(
        "Request received",
        <p className="m-0 text-sm">
          Enquiry #{result.id} is with the school office. Your preferred time is
          pending confirmation.
        </p>,
      ),
    "Send request",
  );
}
