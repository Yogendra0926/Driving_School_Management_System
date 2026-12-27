"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  CreditCard,
  FileText,
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  User,
} from "lucide-react";
import { fetchStudentProfile, extractDocumentOCR } from "@/services/schoolService";
import { run } from "@/services/api";
import { byId, inr, when } from "@/utils/format";
import { form, show, confirm } from "@/utils/modalHelpers";
import { RTO_STATUSES } from "@/config/navigation";
import { Badge } from "@/components/ui/Badge";
import { Btn, Button } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { Facts } from "@/components/ui/Facts";

const TABS = [
  { id: "overview", label: "Overview", icon: User },
  { id: "lessons", label: "Lessons", icon: CalendarDays },
  { id: "progress", label: "Progress", icon: GraduationCap },
  { id: "docs", label: "Documents & Licence", icon: ShieldCheck },
  { id: "payments", label: "Payments", icon: CreditCard },
];

export function UnifiedStudentProfile({
  studentId,
  d,
  onBookLesson,
  onAssessLesson,
  onUploadDoc,
  onCollectPayment,
}) {
  const [tab, setTab] = useState("overview");

  const profileQuery = useQuery({
    queryKey: ["student-profile", studentId],
    queryFn: () => fetchStudentProfile(studentId),
    enabled: Boolean(studentId),
    staleTime: 20 * 1000,
  });

  const staff = ["Owner", "Office"].includes(d?.me?.role);
  const teacher = d?.me?.role === "Instructor";
  const who = (id) => byId(d?.people || [], id)?.name || "—";
  const car = (id) => byId(d?.vehicles || [], id)?.name || "—";

  const data = profileQuery.data;
  const student = data?.student || byId(d?.people || [], studentId);

  if (!student) {
    return <p className="text-sm text-[var(--muted)]">Student not found.</p>;
  }

  const studentBookings =
    data?.bookings ||
    (d?.bookings || [])
      .filter((b) => b.student === studentId)
      .sort((a, b) => (b.start || "").localeCompare(a.start || ""));

  const studentLedger =
    data?.ledger || (d?.ledger || []).filter((l) => l.student === studentId);
  const remainingPractical = studentLedger
    .filter((l) => l.kind === "Practical")
    .reduce((sum, l) => sum + (l.available || 0), 0);
  const remainingTheory = studentLedger
    .filter((l) => l.kind === "Theory")
    .reduce((sum, l) => sum + (l.available || 0), 0);
  const completedCount = studentBookings.filter(
    (b) => b.status === "Completed",
  ).length;
  const totalCount = completedCount + remainingPractical;
  const progressPct = totalCount > 0 ? Math.round((completedCount * 100) / totalCount) : 0;

  const upcomingBookings = studentBookings
    .filter((b) => ["Scheduled", "Confirmed", "In Progress"].includes(b.status))
    .sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  const nextLesson = upcomingBookings[0];
  const assignedInstructorId =
    nextLesson?.teacher || studentBookings[0]?.teacher || null;

  const enrollment =
    data?.enrollment ||
    (d?.enrollments || []).find((e) => e.student === studentId && e.active);
  const course = data?.course || byId(d?.courses || [], enrollment?.course);

  const studentLicence =
    data?.licence ||
    (d?.licences || []).find((l) => l.student === studentId);
  const studentDocs =
    data?.documents ||
    (d?.documents || []).filter((doc) => doc.owner === studentId);
  const studentTx =
    data?.transactions ||
    (d?.transactions || []).filter((t) => t.student === studentId);
  const balance = data?.balance ?? d?.balances?.[studentId] ?? 0;

  const initials = (student.name || "S")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5">
      {/* Profile Header */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--blue)] text-base font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 text-lg font-bold text-[var(--ink)] truncate">
                  {student.name}
                </h2>
                <Badge tone="blue">#{student.id}</Badge>
                {studentLicence?.status && (
                  <Badge
                    tone={
                      studentLicence.status.includes("Completed") ||
                      studentLicence.status.includes("Passed")
                        ? "green"
                        : "amber"
                    }
                  >
                    {studentLicence.status}
                  </Badge>
                )}
              </div>
              <p className="m-0 mt-0.5 text-xs text-[var(--muted)]">
                {course ? course.name : "No active course"} · Instructor:{" "}
                <strong>{assignedInstructorId ? who(assignedInstructorId) : "Unassigned"}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {staff && course && onBookLesson && (
              <Button onClick={() => onBookLesson(student.id)}>
                <Plus size={15} /> Book Lesson
              </Button>
            )}
            {staff && onCollectPayment && (
              <Btn onClick={() => onCollectPayment(student.id)}>
                Collect Payment
              </Btn>
            )}
            {!teacher && (
              <Btn asChild>
                <a href={`/api/report/${student.id}`}>Invoice PDF</a>
              </Btn>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5">
            <small className="block text-[11px] text-[var(--muted)]">Course Progress</small>
            <strong className="text-sm text-[var(--ink)]">
              {progressPct}% ({completedCount}/{totalCount || 0})
            </strong>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5">
            <small className="block text-[11px] text-[var(--muted)]">Remaining Lessons</small>
            <strong className="text-sm text-[var(--ink)]">
              {remainingPractical} Practical · {remainingTheory} Theory
            </strong>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5">
            <small className="block text-[11px] text-[var(--muted)]">Next Lesson</small>
            <strong className="text-sm text-[var(--ink)]">
              {nextLesson ? when(nextLesson.start) : "None scheduled"}
            </strong>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5">
            <small className="block text-[11px] text-[var(--muted)]">Outstanding Fee</small>
            <strong
              className={`text-sm ${
                Number(balance) > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {inr(balance)}
            </strong>
          </div>
        </div>
      </div>

      {/* Internal Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--line)] pb-2" role="tablist">
        {TABS.filter((t) => !teacher || ["overview", "lessons", "progress"].includes(t.id)).map(
          (t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--blue)] text-white"
                    : "text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          },
        )}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="panel space-y-2.5">
            <h3 className="m-0 text-sm font-bold">Contact & Onboarding</h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <Phone size={14} /> <span>{student.phone || "No phone"}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <Mail size={14} /> <span>{student.email || "No email"}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <MapPin size={14} />{" "}
                <span>{student.profile?.pickup || student.profile?.address || "No pickup address"}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <BookOpen size={14} />{" "}
                <span>
                  Preference: {student.profile?.vehicleType || "Any"} ·{" "}
                  {student.profile?.timing || "Flexible"}
                  {student.profile?.female ? " · Woman instructor" : ""}
                </span>
              </div>
            </div>
          </div>

          <div className="panel space-y-3">
            <h3 className="m-0 text-sm font-bold">Quick Actions</h3>
            <div className="flex flex-wrap gap-2">
              {staff && !course && (
                <Btn
                  onClick={() =>
                    form(
                      `Enroll ${student.name}`,
                      "admit",
                      [
                        ["course", (d?.courses || []).map((c) => [c.id, `${c.name} · ${inr(c.price)}`])],
                        "count:number:Units",
                      ],
                      { student: student.id, count: 1 },
                    )
                  }
                >
                  Enroll in Course
                </Btn>
              )}
              {staff && (
                <Btn
                  onClick={() =>
                    form(
                      "Link Guardian / Parent",
                      "guardian",
                      [
                        ["parent", (d?.people || []).filter((p) => p.role === "Parent").map((p) => [p.id, p.name])],
                      ],
                      { student: student.id },
                    )
                  }
                >
                  Link Parent
                </Btn>
              )}
              {staff && (
                <Btn
                  onClick={() =>
                    form(
                      "Update Student Profile",
                      "profile",
                      ["name", "phone", "pickup?", "emergency?", "female:checkbox:Woman instructor"],
                      {
                        id: student.id,
                        name: student.name,
                        phone: student.phone,
                        ...student.profile,
                      },
                    )
                  }
                >
                  Edit Details
                </Btn>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "lessons" && (
        <div className="panel space-y-3">
          <div className="between">
            <h3 className="m-0 text-sm font-bold">Lesson History & Upcoming</h3>
            {staff && course && onBookLesson && (
              <Btn onClick={() => onBookLesson(student.id)}>+ Book Lesson</Btn>
            )}
          </div>
          <DataGrid
            rows={studentBookings}
            size={8}
            cols={{
              When: (b) => when(b.start),
              Type: "kind",
              Instructor: (b) => who(b.teacher),
              Vehicle: (b) => car(b.vehicle),
              Status: (b) => (
                <Badge
                  tone={
                    b.status === "Completed"
                      ? "green"
                      : b.status === "Cancelled" || b.status === "No Show"
                        ? "red"
                        : "blue"
                  }
                >
                  {b.status}
                </Badge>
              ),
            }}
            actions={(b) => (
              <div className="row">
                {["Scheduled", "Confirmed"].includes(b.status) && (staff || teacher) && onAssessLesson && (
                  <Btn onClick={() => onAssessLesson(b)}>Assess</Btn>
                )}
                {["Scheduled", "Confirmed"].includes(b.status) && staff && (
                  <Btn
                    onClick={() =>
                      confirm("Cancel this lesson?", () =>
                        run("cancel", { id: b.id, status: "Cancelled" }),
                      )
                    }
                  >
                    Cancel
                  </Btn>
                )}
              </div>
            )}
          />
        </div>
      )}

      {tab === "progress" && (
        <div className="panel space-y-3">
          <h3 className="m-0 text-sm font-bold">Skill Assessments & Feedback</h3>
          <DataGrid
            rows={studentBookings.filter((b) => b.status === "Completed")}
            size={6}
            cols={{
              Date: (b) => when(b.start),
              Instructor: (b) => who(b.teacher),
              Feedback: (b) => b.details?.feedback || "—",
              Ready: (b) => (b.details?.ready ? <Badge tone="green">Test Ready</Badge> : "In Training"),
            }}
            actions={(b) => (
              <Btn onClick={() => show(`Assessment #${b.id}`, <Facts data={b.details || {}} />)}>
                View
              </Btn>
            )}
          />
        </div>
      )}

      {tab === "docs" && (
        <div className="space-y-4">
          <div className="panel space-y-3">
            <div className="between">
              <h3 className="m-0 text-sm font-bold">Licence & RTO Tracking</h3>
              {staff && (
                <Btn
                  onClick={() =>
                    form(
                      "Update Licence Status",
                      "licence",
                      [
                        ["status", RTO_STATUSES],
                        "issued?:date:LL Issued Date",
                        "expiry?:date:LL Expiry Date",
                      ],
                      {
                        student: student.id,
                        status: studentLicence?.status || "Documents Pending",
                        issued: studentLicence?.issued || "",
                        expiry: studentLicence?.expiry || "",
                      },
                    )
                  }
                >
                  Update RTO Status
                </Btn>
              )}
            </div>
            <Facts
              data={{
                Status: studentLicence?.status || "Documents Pending",
                "LL Issued": studentLicence?.issued || "—",
                "LL Expiry": studentLicence?.expiry || "—",
              }}
            />
          </div>

          <div className="panel space-y-3">
            <div className="between">
              <h3 className="m-0 text-sm font-bold">Uploaded Documents</h3>
              {onUploadDoc && (
                <div className="row">
                  <Btn onClick={() => onUploadDoc(student.id, "ID")}>Upload ID</Btn>
                  <Btn onClick={() => onUploadDoc(student.id, "Medical")}>Upload Medical</Btn>
                  <Btn onClick={() => onUploadDoc(student.id, "Signature")}>Signature</Btn>
                </div>
              )}
            </div>
            <DataGrid
              rows={studentDocs}
              size={6}
              cols={{
                Type: "kind",
                File: "filename",
                Status: (doc) => (
                  <Badge tone={doc.status === "Verified" ? "green" : "amber"}>
                    {doc.status}
                  </Badge>
                ),
              }}
              actions={(doc) => (
                <div className="row">
                  <Btn asChild>
                    <a href={`/api/files/${doc.id}`} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  </Btn>
                  {staff && doc.status !== "Verified" && (
                    <Btn onClick={() => run("verify", { id: doc.id, status: "Verified" })}>
                      Verify
                    </Btn>
                  )}
                  {staff && (
                    <Btn
                      onClick={async () => {
                        const res = await extractDocumentOCR(doc.id);
                        show("OCR Extraction", <Facts data={res} />);
                      }}
                    >
                      OCR
                    </Btn>
                  )}
                </div>
              )}
            />
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div className="panel space-y-3">
          <div className="between">
            <h3 className="m-0 text-sm font-bold">Fee Ledger & Invoices</h3>
            <div className="row">
              {staff && onCollectPayment && (
                <Button onClick={() => onCollectPayment(student.id)}>
                  Collect Payment
                </Button>
              )}
              <Btn asChild>
                <a href={`/api/report/${student.id}`}>Download PDF</a>
              </Btn>
            </div>
          </div>
          <DataGrid
            rows={studentTx}
            size={8}
            cols={{
              Date: (t) => t.created?.slice(0, 10),
              Kind: "kind",
              Method: "method",
              Reference: "reference",
              Amount: (t) => inr(t.amount),
            }}
          />
        </div>
      )}
    </div>
  );
}
