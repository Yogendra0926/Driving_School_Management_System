"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { useAppStore } from "@/lib/store";
import { getSectionHref, resolveSection } from "@/config/navigation";
import { form, show } from "@/utils/modalHelpers";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { Btn } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { Facts } from "@/components/ui/Facts";
import { LoadingState, ErrorState } from "@/components/ui/EmptyState";

const FloatingAIChat = dynamic(
  () =>
    import("@/components/dashboard/FloatingAIChat").then(
      (mod) => mod.FloatingAIChat,
    ),
  { ssr: false },
);

function getActiveSection(pathname = "", role = "Owner") {
  let raw = "Dashboard";
  if (pathname.startsWith("/app/")) {
    raw = decodeURIComponent(pathname.replace("/app/", "").split("/")[0] || "Dashboard");
  } else if (pathname.startsWith("/admin/users")) {
    raw = "Settings";
  } else if (pathname.startsWith("/admin/students")) {
    raw = "Students";
  } else if (pathname.startsWith("/admin/instructors")) {
    raw = "Fleet & Staff";
  } else if (pathname.startsWith("/admin/courses")) {
    raw = "Students";
  } else if (pathname.startsWith("/admin/bookings")) {
    raw = "Scheduling";
  } else if (pathname.startsWith("/admin/settings")) {
    raw = "Settings";
  } else if (pathname.startsWith("/instructor")) {
    raw = "Today's Lessons";
  } else if (pathname.startsWith("/student")) {
    raw = "Home";
  }
  return resolveSection(raw, role).module;
}

function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, user, nav, live, isLoading, isError, refetch, logout } = useAuth();
  const [slim, setSlim] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const activeSection = getActiveSection(pathname, user.role);
  const notices = data.notices || [];
  const unreadCount = notices.filter((n) => !n.seen).length;

  function handleToggleSidebar() {
    if (typeof window !== "undefined" && window.innerWidth < 850) {
      setMobileOpen((v) => !v);
    } else {
      setSlim((v) => !v);
    }
  }

  function openEditProfile() {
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
              ["licence?", ["None", "Learner", "Full"], "Licence status"],
              ["timing?", ["Morning", "Evening", "Flexible"], "Preferred time"],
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
    );
  }

  function openChangePassword() {
    form(
      "Change password",
      "password",
      ["password:password:New password · 10+ characters"],
      { id: user.id },
      logout,
    );
  }

  function openSearch() {
    const list = [
      ...nav.map((name) => ({ name, to: name })),
      ...(data.people || []).map((x) => ({
        name: `${x.name} · ${x.role}`,
        to:
          x.role === "Student" && nav.includes("Students")
            ? "Students"
            : nav.includes("Scheduling")
              ? "Scheduling"
              : nav[0],
        x,
      })),
      ...(data.leads || []).map((x) => ({
        name: `${x.name} · ${x.phone}`,
        to: "Enquiries",
        x,
      })),
      ...(data.vehicles || []).map((x) => ({
        name: `${x.name} · ${x.registration}`,
        to: nav.includes("Fleet & Staff") ? "Fleet & Staff" : nav[0],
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
          notices={notices}
          demo={Boolean(data.demo)}
          onToggleSidebar={handleToggleSidebar}
          onSearch={openSearch}
          onOpenEditProfile={openEditProfile}
          onOpenChangePassword={openChangePassword}
          onLogout={logout}
        />
        <main className="work">{children}</main>
      </div>
      {activeSection !== "AI Assistant" && <FloatingAIChat />}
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
