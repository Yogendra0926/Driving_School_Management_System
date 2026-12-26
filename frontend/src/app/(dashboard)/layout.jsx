"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { useAppStore } from "@/lib/store";
import { getSectionHref } from "@/config/navigation";
import { form, show } from "@/utils/modalHelpers";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { Button, Btn } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { Facts } from "@/components/ui/Facts";
import { LoadingState, ErrorState } from "@/components/ui/EmptyState";
import { FloatingAIChat } from "@/components/dashboard/FloatingAIChat";

function getActiveSection(pathname = "") {
  if (pathname.startsWith("/app/")) {
    return decodeURIComponent(pathname.replace("/app/", "").split("/")[0] || "Overview");
  }
  if (pathname.startsWith("/admin/users")) return "Settings";
  if (pathname.startsWith("/admin/students")) return "Learners";
  if (pathname.startsWith("/admin/instructors")) return "Team";
  if (pathname.startsWith("/admin/courses")) return "Settings";
  if (pathname.startsWith("/admin/bookings")) return "Schedule";
  if (pathname.startsWith("/admin/settings")) return "Settings";
  return "Overview";
}

function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, user, nav, live, isLoading, isError, refetch, logout } = useAuth();
  const [slim, setSlim] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeSection = getActiveSection(pathname);

  if (isLoading) {
    return (
      <div className="p-8">
        <LoadingState message="Loading FirstGear…" />
      </div>
    );
  }

  if (isError || !data || !user) {
    return (
      <div className="auth">
        <div className="w-full max-w-md">
          <ErrorState
            title="Connection failed"
            message="Could not connect to the FirstGear backend service. Please make sure the server is running and try again."
            onRetry={refetch}
          />
        </div>
      </div>
    );
  }

  const unreadCount = (data.notices || []).filter((n) => !n.seen).length;

  function handleToggleSidebar() {
    if (typeof window !== "undefined" && window.innerWidth < 850) {
      setMobileOpen((v) => !v);
    } else {
      setSlim((v) => !v);
    }
  }

  function openProfile() {
    show(
      user.name,
      <div className="space-y-4">
        <p className="m-0 text-sm">
          {user.email} · {user.role}
        </p>
        <div className="row">
          <Btn
            onClick={() =>
              form(
                "My profile",
                "profile",
                [
                  "name",
                  "phone",
                  ...(user.role === "Student"
                    ? [
                        "dob?:date:Date of birth",
                        "address?:area:Residential address",
                        "emergencyName?:text:Emergency contact name",
                        [
                          "vehicleType?",
                          ["Car", "Scooter", "Undecided"],
                          "Vehicle preference",
                        ],
                        [
                          "licence?",
                          ["None", "Learner", "Full"],
                          "Licence status",
                        ],
                        [
                          "timing?",
                          ["Morning", "Evening", "Flexible"],
                          "Preferred time",
                        ],
                        "female:checkbox:Require a woman instructor",
                      ]
                    : []),
                  "pickup?",
                  "emergency?",
                  "reminders:checkbox:Reminder notifications",
                  "emailAlerts:checkbox:Email alerts when configured (disabled in demos)",
                ],
                {
                  name: user.name,
                  phone: user.phone,
                  reminders: true,
                  ...user.profile,
                },
              )
            }
          >
            Edit profile
          </Btn>
          <Btn
            onClick={() =>
              form(
                "Change password",
                "password",
                ["password:password:New password · 10+ characters"],
                { id: user.id },
                logout,
              )
            }
          >
            Change password
          </Btn>
          <Button onClick={logout}>Log out</Button>
        </div>
      </div>,
    );
  }

  function openSearch() {
    const list = [
      ...nav.map((name) => ({ name, to: name })),
      ...(data.people || []).map((x) => ({
        name: `${x.name} · ${x.role}`,
        to:
          x.role === "Student" && nav.includes("Learners")
            ? "Learners"
            : "Schedule",
        x,
      })),
      ...(data.leads || []).map((x) => ({
        name: `${x.name} · ${x.phone}`,
        to: "Enquiries",
        x,
      })),
      ...(data.vehicles || []).map((x) => ({
        name: `${x.name} · ${x.registration}`,
        to: "Schedule",
        x,
      })),
    ];

    show(
      "Search FirstGear",
      <DataGrid
        rows={list}
        size={6}
        cols={{ Matches: "name" }}
        actions={(item) => (
          <Btn
            onClick={() => {
              useAppStore.getState().setModal(null);
              router.push(getSectionHref(item.to));
              if (item.x) show(item.name, <Facts data={item.x} />);
            }}
          >
            Open
          </Btn>
        )}
      />,
    );
  }

  return (
    <div className={`shell ${slim ? "slim" : ""}`}>
      <Sidebar
        nav={nav}
        activeSection={activeSection}
        role={user.role}
        slim={slim}
        onLogout={logout}
      />

      <MobileNavigation
        mode="dashboard"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        nav={nav}
        activeSection={activeSection}
        role={user.role}
        onLogout={logout}
      />

      <div className="workspace">
        <DashboardHeader
          user={user}
          activeSection={activeSection}
          live={live}
          unreadCount={unreadCount}
          onToggleSidebar={handleToggleSidebar}
          onSearch={openSearch}
          onOpenProfile={openProfile}
        />
        <main className="work">{children}</main>
      </div>
      {user.role === "Student" && activeSection !== "AI Assistant" && (
        <FloatingAIChat />
      )}
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <AuthProvider>
      <DashboardShell>{children}</DashboardShell>
    </AuthProvider>
  );
}
