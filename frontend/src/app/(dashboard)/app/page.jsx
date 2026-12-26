"use client";

import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { LoadingState } from "@/components/ui/EmptyState";

export default function AppHomePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <DashboardView page="Overview" />
    </Suspense>
  );
}
