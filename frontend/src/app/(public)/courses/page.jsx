"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchSchool } from "@/services/schoolService";
import { openEnquiryModal } from "@/components/forms/EnquiryModal";
import { HomeCourses } from "@/components/home/Courses";
import { CTA } from "@/components/home/CTA";

export default function PublicCoursesPage() {
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ["school"],
    queryFn: fetchSchool,
  });

  return (
    <>
      <HomeCourses
        courses={school?.courses || []}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        onEnquire={(courseId) =>
          school?.courses?.length &&
          openEnquiryModal({ courses: school.courses, courseId, trial: false })
        }
      />
      <CTA
        disableContact={!school}
        onContact={() =>
          school?.courses?.length &&
          openEnquiryModal({ courses: school.courses, trial: true })
        }
      />
    </>
  );
}
