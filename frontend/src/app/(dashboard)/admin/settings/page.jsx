"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function AdminSettingsPage() {
  return (
    <RoleGuard allowedRoles={["Owner"]}>
      <DashboardView page="Settings" />
    </RoleGuard>
  );
}
