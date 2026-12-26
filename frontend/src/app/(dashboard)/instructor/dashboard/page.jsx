"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function InstructorDashboardPage() {
  return (
    <RoleGuard allowedRoles={["Instructor"]}>
      <DashboardView page="Overview" />
    </RoleGuard>
  );
}
