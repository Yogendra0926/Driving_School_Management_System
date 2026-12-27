"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { resolveSection, ROLE_NAV_PATHS, SECONDARY_SECTIONS } from "@/config/navigation";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { LoadingState } from "@/components/ui/EmptyState";

function SectionContent() {
  const params = useParams();
  const { user, data, isLoading } = useAuth();
  const rawSection = decodeURIComponent(params?.page || "Dashboard");

  if (isLoading) return <LoadingState />;

  const role = user?.role || "Owner";
  const resolved = resolveSection(rawSection, role);
  const allowed = ROLE_NAV_PATHS[role] || [];

  const isDemoAllowed = resolved.module !== "Demo Center" || Boolean(data?.demo);
  const isSecondaryAllowed =
    SECONDARY_SECTIONS.includes(resolved.module) &&
    isDemoAllowed &&
    (resolved.module !== "Settings" || role === "Owner") &&
    (resolved.module !== "History" || ["Owner", "Office"].includes(role));

  if (!allowed.includes(resolved.module) && !isSecondaryAllowed) {
    return (
      <section className="panel space-y-3">
        <p className="m-0">You do not have access to “{rawSection}”.</p>
        <Link href="/app">Return to dashboard</Link>
      </section>
    );
  }

  return <DashboardView page={rawSection} />;
}

export default function AppSectionPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SectionContent />
    </Suspense>
  );
}
