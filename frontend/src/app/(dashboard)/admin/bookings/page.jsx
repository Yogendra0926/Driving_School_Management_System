"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function AdminBookingsPage() {
  return (
    <RoleGuard allowedRoles={["Owner", "Office"]}>
      <DashboardView page="Schedule" />
    </RoleGuard>
  );
}
