"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { AdminCoursesView } from "@/components/dashboard/AdminCoursesView";

export default function AdminCoursesPage() {
  return (
    <RoleGuard allowedRoles={["Owner"]}>
      <AdminCoursesView />
    </RoleGuard>
  );
}
