"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function StudentDashboardPage() {
  return (
    <RoleGuard allowedRoles={["Student", "Parent"]}>
      <DashboardView page="Overview" />
    </RoleGuard>
  );
}
