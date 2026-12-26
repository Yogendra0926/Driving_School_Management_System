"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { AdminUsersView } from "@/components/dashboard/AdminUsersView";

export default function AdminUsersPage() {
  return (
    <RoleGuard allowedRoles={["Owner"]}>
      <AdminUsersView />
    </RoleGuard>
  );
}
