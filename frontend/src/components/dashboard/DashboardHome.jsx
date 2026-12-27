"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CarFront,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  ShieldAlert,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { today, when, inr, byId } from "@/utils/format";
import { Badge } from "@/components/ui/Badge";
import { Btn, Button } from "@/components/ui/Button";

function KpiCard({ icon: Icon, label, value, tone = "blue" }) {
  const toneCls =
    tone === "amber"
      ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
      : tone === "green"
        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
        : "bg-[var(--soft)] text-[var(--blue)]";

  return (
    <div className="panel metric flex items-center gap-3.5 p-4">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneCls}`}
      >
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <small className="block truncate text-xs font-medium text-[var(--muted)]">
          {label}
        </small>
        <strong className="block truncate text-xl font-bold text-[var(--ink)]">
          {value}
        </strong>
      </div>
    </div>
  );
}

export function DashboardHome({
  d,
  selectedStudent,
  chooser,
  onNavigate,
  onOpenBooking,
  onOpenAddStudent,
  onOpenCollectPayment,
  onOpenReportBreakdown,
  onOpenStudentProfile,
  onOpenLesson,
  onAssessLesson,
}) {
  const {
    me,
    people = [],
    bookings = [],
    vehicles = [],
    courses = [],
    enrollments = [],
    leads = [],
    licences = [],
    balances = {},
    ledger = [],
    earnings = {},
  } = d;

  const role = me.role;
  const staff = ["Owner", "Office"].includes(role);
  const teacher = role === "Instructor";
  const student = role === "Student";
  const parent = role === "Parent";
  const todayStr = today();

  const peopleMap = useMemo(() => {
    const m = new Map();
    for (const p of people) m.set(p.id, p);
    return m;
  }, [people]);
  const vehicleMap = useMemo(() => {
    const m = new Map();
    for (const v of vehicles) m.set(v.id, v);
    return m;
  }, [vehicles]);
  const who = (id) => peopleMap.get(id)?.name || "—";
  const car = (id) => vehicleMap.get(id)?.name || "—";

  const todayLessons = useMemo(
    () =>
      bookings
        .filter((b) => (b.start || "").startsWith(todayStr))
        .sort((a, b) => (a.start || "").localeCompare(b.start || "")),
    [bookings, todayStr],
  );

  // Staff Alerts (licences expiring, vehicle maintenance/insurance, enquiry follow-ups, breakdowns)
  const alerts = useMemo(() => {
    if (!staff) return [];
    const list = [];
    for (const v of vehicles) {
      if (v.status !== "Available") {
        list.push({
          id: `v-${v.id}`,
          title: `${v.name} is ${v.status}`,
          sub: v.registration,
          tone: "amber",
          action: () => onNavigate("Fleet & Staff"),
        });
      }
    }
    for (const l of licences) {
      if (l.expiry && l.expiry <= today(14)) {
        list.push({
          id: `l-${l.id}`,
          title: `${who(l.student)} · LL expires ${l.expiry}`,
          sub: l.status,
          tone: "amber",
          action: () => onOpenStudentProfile?.(l.student),
        });
      }
    }
    for (const e of leads) {
      if (
        !["Converted", "Lost"].includes(e.status) &&
        e.details?.follow &&
        e.details.follow <= todayStr
      ) {
        list.push({
          id: `e-${e.id}`,
          title: `Follow up: ${e.name}`,
          sub: e.phone,
          tone: "blue",
          action: () => onNavigate("Enquiries"),
        });
      }
    }
    return list.slice(0, 6);
  }, [staff, vehicles, licences, leads, todayStr]);

  if (staff) {
    const activeStudents = enrollments.filter((e) => e.active).length;
    const pendingFees = Object.values(balances).reduce(
      (sum, val) => sum + Math.max(0, Number(val || 0)),
      0,
    );
    const availableVehicles = vehicles.filter(
      (v) => v.status === "Available",
    ).length;

    return (
      <div className="space-y-6">
        {/* 4 Primary KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard icon={Users} label="Active Students" value={activeStudents} />
          <KpiCard
            icon={CalendarDays}
            label="Today's Lessons"
            value={todayLessons.length}
          />
          <KpiCard
            icon={Wallet}
            label="Pending Fees"
            value={inr(pendingFees)}
            tone={pendingFees > 0 ? "amber" : "green"}
          />
          <KpiCard
            icon={CarFront}
            label="Available Vehicles"
            value={`${availableVehicles}/${vehicles.length}`}
            tone={availableVehicles > 0 ? "green" : "amber"}
          />
        </div>

        {/* Quick Actions */}
        <section className="panel">
          <div className="between mb-3">
            <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
              Quick Actions
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={onOpenAddStudent}>
              <UserPlus size={15} /> Add Student
            </Button>
            <Btn onClick={() => onOpenBooking()}>
              <CalendarPlus size={15} /> Book Lesson
            </Btn>
            <Btn onClick={() => onOpenCollectPayment()}>
              <CreditCard size={15} /> Collect Payment
            </Btn>
            <Btn onClick={onOpenReportBreakdown}>
              <Wrench size={15} /> Report Breakdown
            </Btn>
          </div>
        </section>

        {/* Today's Schedule + Important Alerts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="panel lg:col-span-2 space-y-3">
            <div className="between">
              <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
                Today&apos;s Schedule
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("Scheduling")}
                className="text-xs font-semibold text-[var(--blue)] hover:underline"
              >
                Full calendar
              </button>
            </div>
            {!todayLessons.length ? (
              <div className="rounded-xl border border-dashed border-[var(--line)] py-8 text-center text-xs text-[var(--muted)]">
                No lessons scheduled for today.
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {todayLessons.slice(0, 8).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenStudentProfile?.(b.student)}
                        className="font-semibold text-[var(--ink)] hover:text-[var(--blue)] text-left"
                      >
                        {who(b.student)}
                      </button>
                      <p className="m-0 text-[11px] text-[var(--muted)]">
                        {when(b.start)} · {b.kind} · {who(b.teacher)} ·{" "}
                        {car(b.vehicle)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          b.status === "Completed"
                            ? "green"
                            : b.status === "Cancelled"
                              ? "red"
                              : "blue"
                        }
                      >
                        {b.status}
                      </Badge>
                      <Btn onClick={() => onOpenLesson?.(b)}>Details</Btn>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel space-y-3">
            <div className="between">
              <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
                Important Alerts
              </h2>
              {alerts.length > 0 && <Badge tone="amber">{alerts.length}</Badge>}
            </div>
            {!alerts.length ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] py-8 text-center text-xs text-[var(--muted)]">
                <CheckCircle2 size={20} className="mb-1.5 text-emerald-500" />
                All clear. No urgent alerts.
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={a.action}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 text-left text-xs hover:border-[var(--blue)] transition-colors"
                  >
                    <AlertTriangle
                      size={15}
                      className="mt-0.5 shrink-0 text-amber-500"
                    />
                    <div className="min-w-0">
                      <p className="m-0 font-semibold text-[var(--ink)] truncate">
                        {a.title}
                      </p>
                      <small className="text-[var(--muted)]">{a.sub}</small>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (teacher) {
    const completedToday = todayLessons.filter(
      (b) => b.status === "Completed",
    ).length;
    const upcomingCount = bookings.filter((b) =>
      ["Scheduled", "Confirmed", "In Progress"].includes(b.status),
    ).length;
    const myEarnings = earnings[me.id] || {};

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            icon={CalendarDays}
            label="Today's Lessons"
            value={todayLessons.length}
          />
          <KpiCard
            icon={CheckCircle2}
            label="Completed Today"
            value={completedToday}
            tone="green"
          />
          <KpiCard icon={Users} label="Upcoming Queue" value={upcomingCount} />
          <KpiCard
            icon={Wallet}
            label="Monthly Earnings"
            value={myEarnings.Monthly || "—"}
          />
        </div>

        <section className="panel space-y-3">
          <div className="between">
            <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
              Today&apos;s Lesson Queue
            </h2>
            <div className="row">
              <Btn onClick={() => onNavigate("Schedule")}>Full Schedule</Btn>
              <Btn onClick={() => onNavigate("Report Issue")}>
                <ShieldAlert size={14} /> Report Issue
              </Btn>
            </div>
          </div>
          {!todayLessons.length ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] py-8 text-center text-xs text-[var(--muted)]">
              No lessons assigned for today.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {todayLessons.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <strong className="text-[var(--ink)]">{who(b.student)}</strong>
                    <p className="m-0 text-[11px] text-[var(--muted)]">
                      {when(b.start)} · {b.kind} · {car(b.vehicle)}
                    </p>
                  </div>
                  <div className="row">
                    <Badge>{b.status}</Badge>
                    {["Scheduled", "Confirmed", "In Progress"].includes(b.status) && (
                      <Button onClick={() => onAssessLesson?.(b)}>
                        End & Assess
                      </Button>
                    )}
                    <Btn onClick={() => onOpenLesson?.(b)}>Open</Btn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Student & Parent Home
  const targetId = student ? me.id : selectedStudent;
  const activeEnrol = enrollments.find((e) => e.student === targetId && e.active);
  const activeCourse = byId(courses, activeEnrol?.course);
  const remCredits = ledger
    .filter((l) => l.student === targetId && l.kind === "Practical")
    .reduce((sum, l) => sum + (l.available || 0), 0);
  const myBookings = bookings.filter((b) => b.student === targetId);
  const completedLessons = myBookings.filter((b) => b.status === "Completed").length;
  const upcomingLessons = myBookings
    .filter((b) => ["Scheduled", "Confirmed", "In Progress"].includes(b.status))
    .sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  const nextLesson = upcomingLessons[0];
  const balance = balances[targetId] || 0;
  const myLicence = licences.find((l) => l.student === targetId);

  return (
    <div className="space-y-6">
      {parent && chooser && (
        <div className="panel flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[var(--muted)]">
            Viewing learner:
          </span>
          {chooser}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={BookOpen}
          label="Remaining Lessons"
          value={remCredits}
        />
        <KpiCard
          icon={GraduationCap}
          label="Completed Lessons"
          value={completedLessons}
          tone="green"
        />
        <KpiCard
          icon={CalendarDays}
          label={parent ? "Licence Status" : "Next Lesson"}
          value={
            parent
              ? myLicence?.status || "Pending"
              : nextLesson
                ? when(nextLesson.start)
                : "None"
          }
        />
        <KpiCard
          icon={Wallet}
          label="Outstanding Fee"
          value={inr(balance)}
          tone={Number(balance) > 0 ? "amber" : "green"}
        />
      </div>

      {student && !activeCourse && (
        <section className="panel flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="m-0 text-base font-bold">Choose your driving course</h2>
            <p className="m-0 text-xs text-[var(--muted)]">
              Select a course package to unlock lesson booking and licence tracking.
            </p>
          </div>
          <Button onClick={() => onNavigate("Courses")}>Explore Courses</Button>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="panel lg:col-span-2 space-y-3">
          <div className="between">
            <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
              Upcoming Lessons
            </h2>
            {student && activeCourse && (
              <Button onClick={() => onOpenBooking(targetId)}>
                <CalendarPlus size={15} /> Book Lesson
              </Button>
            )}
          </div>
          {!upcomingLessons.length ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] py-8 text-center text-xs text-[var(--muted)]">
              No upcoming lessons scheduled.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {upcomingLessons.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <strong className="text-[var(--ink)]">{when(b.start)}</strong>
                    <p className="m-0 text-[11px] text-[var(--muted)]">
                      {b.kind} · {who(b.teacher)} · {car(b.vehicle)}
                    </p>
                  </div>
                  <div className="row">
                    <Badge tone="blue">{b.status}</Badge>
                    <Btn onClick={() => onOpenLesson?.(b)}>Details</Btn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel space-y-3">
          <h2 className="m-0 text-sm font-bold text-[var(--ink)]">
            {activeCourse ? activeCourse.name : "Quick Links"}
          </h2>
          <div className="flex flex-col gap-2">
            <Btn onClick={() => onNavigate(student ? "My Progress" : "Progress")}>
              View Skill Progress & Practice
            </Btn>
            <Btn onClick={() => onNavigate(student ? "Licence" : "Progress")}>
              Licence Status ({myLicence?.status || "Pending"})
            </Btn>
            <Btn onClick={() => onNavigate("Payments")}>
              Payments & Invoices
            </Btn>
          </div>
        </section>
      </div>
    </div>
  );
}
