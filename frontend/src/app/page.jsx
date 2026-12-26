"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchSchool } from "@/services/schoolService";
import { openEnquiryModal } from "@/components/forms/EnquiryModal";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { Features } from "@/components/home/Features";
import { HomeCourses } from "@/components/home/Courses";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Testimonials } from "@/components/home/Testimonials";
import { CTA } from "@/components/home/CTA";

export default function HomePage() {
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ["school"],
    queryFn: fetchSchool,
  });

  const handleEnquire = (courseId, trial = true) => {
    if (!school?.courses?.length) return;
    openEnquiryModal({ courses: school.courses, courseId, trial });
  };

  return (
    <div className="landing flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero
          schoolData={school}
          isError={isError}
          onBookTrial={() => handleEnquire(school?.courses?.[1]?.id, true)}
        />
        <Features />
        <HomeCourses
          courses={school?.courses || []}
          isLoading={isLoading}
          isError={isError}
          onRetry={refetch}
          onEnquire={(courseId) => handleEnquire(courseId, false)}
          showAllLink
        />
        <WhyChooseUs />
        <HowItWorks />
        <Testimonials
          instructors={school?.instructors || []}
          isDemo={Boolean(school?.demo)}
        />
        <CTA
          disableContact={!school}
          onContact={() => handleEnquire(undefined, false)}
        />
      </main>
      <Footer />
    </div>
  );
}
