"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { LoadingState } from "@/components/ui/EmptyState";

function SectionContent() {
  const params = useParams();
  const { nav, isLoading } = useAuth();
  const section = decodeURIComponent(params?.page || "Overview");

  if (isLoading) return <LoadingState />;
  if (!nav.includes(section)) {
    return (
      <section className="panel space-y-3">
        <p className="m-0">You do not have access to “{section}”.</p>
        <Link href="/app">Return to overview</Link>
      </section>
    );
  }

  return <DashboardView page={section} />;
}

export default function AppSectionPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SectionContent />
    </Suspense>
  );
}
