"use client";

import { useState } from "react";
import { UserPlus, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { options } from "@/utils/format";
import { form, confirm, openRecoveryCode } from "@/utils/modalHelpers";
import { Button, Btn } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataGrid } from "@/components/ui/DataGrid";

export function AdminUsersView() {
  const { data } = useAuth();
  const [roleFilter, setRoleFilter] = useState("");
  if (!data) return null;

  const people = data.people || [];
  const courses = data.courses || [];
  const roles = [...new Set(people.map((x) => x.role))];
  const filtered = people.filter((x) => !roleFilter || x.role === roleFilter);

  const shiftFields = [
    "from:number:Shift start hour",
    "to:number:Shift end hour",
    "skills:skills:Qualifications",
    "rate:number:Hourly rate INR",
    "female:checkbox:Female instructor",
  ];

  const createAccount = (role) =>
    form(
      `Add ${role}`,
      "account",
      [
        "name",
        "email:email",
        "phone",
        "password:password:Temporary password · minimum 10 characters",
        ...(role === "Student"
          ? [
              ["course", options(courses)],
              "pickup?",
              "emergency?",
              "count:number:Units · refresher only",
            ]
          : role === "Instructor"
            ? shiftFields
            : []),
      ],
      { role, from: 6, to: 14, rate: 300, count: 1 },
    );

  return (
    <div className="space-y-5">
      <div className="between title">
        <div>
          <small>Owner workspace · User Management</small>
          <h1>Users</h1>
        </div>
        <div className="row">
          {["Student", "Parent", "Instructor", "Office"].map((role) => (
            <Button key={role} onClick={() => createAccount(role)}>
              <UserPlus /> Add {role}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-blue-200/70 bg-[var(--soft)] p-3.5 text-xs text-[var(--ink)] dark:border-blue-900/50">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--blue)]" />
        <span>
          Showing backend-authorized user actions only: add account, issue reset
          code, toggle active status, and reset password. Account deletion and
          role reassignment endpoints are not provided by the existing backend.
        </span>
      </div>

      <div className="row">
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">All roles</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <DataGrid
        rows={filtered}
        cols={{
          ID: "id",
          Name: "name",
          Email: "email",
          Phone: "phone",
          Role: (x) => <Badge>{x.role}</Badge>,
          Status: (x) => <Badge>{x.active ? "Active" : "Inactive"}</Badge>,
        }}
        actions={(x) => (
          <>
            <Btn disabled={!x.active} onClick={() => openRecoveryCode(x)}>
              Issue reset code
            </Btn>
            <Btn
              onClick={() =>
                confirm("Change account status?", "activate", { id: x.id })
              }
            >
              Toggle active
            </Btn>
            <Btn
              onClick={() =>
                form(
                  "Reset password",
                  "password",
                  ["password:password:New password"],
                  { id: x.id },
                )
              }
            >
              Reset password
            </Btn>
          </>
        )}
      />
    </div>
  );
}
