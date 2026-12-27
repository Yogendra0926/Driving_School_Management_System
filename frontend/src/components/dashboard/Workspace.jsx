"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Plus, ChevronRight, ArrowUpRight, Sparkles } from "lucide-react";
import { run } from "@/services/api";
import {
  adminReassignLesson,
  cancelLessonApi,
  draftEnquiryReply,
  extractDocumentOCR,
  openRazorpayCheckout,
  submitCourseReview,
} from "@/services/schoolService";
import {
  RTO_STATUSES,
  LIVE_LESSON_STATUSES,
  getSectionHref,
  resolveSection,
} from "@/config/navigation";
import {
  today,
  when,
  inr,
  byId,
  options,
  leadFields,
} from "@/utils/format";
import {
  form,
  confirm,
  show,
  outcome,
  openRecoveryCode,
} from "@/utils/modalHelpers";
import { Button, Btn } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataGrid } from "@/components/ui/DataGrid";
import { Facts } from "@/components/ui/Facts";
import {
  CoursesPanel,
  OrdersTable,
  Availability,
} from "@/components/dashboard/CoursesPanel";
import { BookingWizardModal } from "@/components/dashboard/BookingWizardModal";
import { DashboardHome } from "@/components/dashboard/DashboardHome";
import { UnifiedStudentProfile } from "@/components/dashboard/UnifiedStudentProfile";

const AvailableResourcesPanel = dynamic(
  () =>
    import("@/components/dashboard/AvailableResourcesPanel").then(
      (mod) => mod.AvailableResourcesPanel,
    ),
  { ssr: false, loading: () => <p className="text-xs">Loading availability…</p> },
);

const AIAssistantPanel = dynamic(
  () =>
    import("@/components/dashboard/AIAssistantPanel").then(
      (mod) => mod.AIAssistantPanel,
    ),
  { ssr: false, loading: () => <p className="text-xs">Loading AI Assistant…</p> },
);

const Insights = dynamic(
  () =>
    import("@/components/dashboard/InsightsPanel").then((mod) => mod.Insights),
  { ssr: false, loading: () => <p className="text-xs">Loading analytics…</p> },
);

const Calendar = dynamic(
  () =>
    import("@/components/dashboard/InsightsPanel").then((mod) => mod.Calendar),
  { ssr: false, loading: () => <p className="text-xs">Loading calendar…</p> },
);

const Coach = dynamic(
  () => import("@/components/dashboard/InsightsPanel").then((mod) => mod.Coach),
  { ssr: false, loading: () => <p className="text-xs">Loading coach…</p> },
);

const Progress = dynamic(
  () =>
    import("@/components/dashboard/InsightsPanel").then((mod) => mod.Progress),
  { ssr: false, loading: () => <p className="text-xs">Loading progress…</p> },
);

const Quiz = dynamic(
  () => import("@/components/dashboard/InsightsPanel").then((mod) => mod.Quiz),
  { ssr: false, loading: () => <p className="text-xs">Loading quiz…</p> },
);

const Upload = dynamic(
  () => import("@/components/dashboard/InsightsPanel").then((mod) => mod.Upload),
  { ssr: false, loading: () => <p className="text-xs">Loading uploader…</p> },
);

function MiniCards({ items = {} }) {
  return (
    <div className="quad">
      {Object.entries(items).map(([name, val]) => (
        <div className="panel metric" key={name}>
          <small>{name}</small>
          <b>{val}</b>
        </div>
      ))}
    </div>
  );
}

const PickupMap = dynamic(
  () =>
    import("@/components/dashboard/PickupMap").then((mod) => mod.PickupMap),
  { ssr: false, loading: () => <p>Loading map…</p> },
);

export function Workspace({ d, page = "Overview" }) {
  const router = useRouter();
  const {
    me,
    people = [],
    bookings = [],
    vehicles = [],
    courses = [],
    ledger = [],
    transactions = [],
    settings,
  } = d;

  const staff = ["Owner", "Office"].includes(me.role);
  const owner = me.role === "Owner";
  const teacher = me.role === "Instructor";
  const student = me.role === "Student";

  const students = useMemo(
    () => people.filter((x) => x.role === "Student"),
    [people],
  );
  const teachers = useMemo(
    () => people.filter((x) => x.role === "Instructor"),
    [people],
  );

  const [selectedStudent, setSelectedStudent] = useState(students[0]?.id);
  const [board, setBoard] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [schedStudent, setSchedStudent] = useState("");
  const [schedTeacher, setSchedTeacher] = useState("");
  const [schedVehicle, setSchedVehicle] = useState("");
  const [schedStatus, setSchedStatus] = useState("");
  const [subTabs, setSubTabs] = useState({});

  const resolved = resolveSection(page, me.role);
  const activeModule = resolved.module;
  const getTab = (mod, fallback) =>
    subTabs[mod] || (activeModule === mod && resolved.tab) || fallback;
  const setTab = (mod, tab) =>
    setSubTabs((prev) => ({ ...prev, [mod]: tab }));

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
  const courseMap = useMemo(() => {
    const m = new Map();
    for (const c of courses) m.set(c.id, c);
    return m;
  }, [courses]);
  const enrollmentCourseByStudent = useMemo(() => {
    const m = new Map();
    for (const e of d.enrollments || []) {
      if (!m.has(e.student) || e.active) m.set(e.student, e.course);
    }
    return m;
  }, [d.enrollments]);
  const creditsByStudentKind = useMemo(() => {
    const m = new Map();
    for (const l of ledger) {
      const key = `${l.student}:${l.kind}`;
      m.set(key, (m.get(key) || 0) + (l.available || 0));
    }
    return m;
  }, [ledger]);

  const navigateSection = (section) => router.push(getSectionHref(section));
  const who = (i) => peopleMap.get(i)?.name || "—";
  const car = (i) => vehicleMap.get(i)?.name || "—";
  const pack = (i) => courseMap.get(enrollmentCourseByStudent.get(i));
  const enrolled = useMemo(
    () => students.filter((x) => enrollmentCourseByStudent.has(x.id)),
    [students, enrollmentCourseByStudent],
  );
  const credits = (i, k = "Practical") =>
    creditsByStudentKind.get(`${i}:${k}`) || 0;
  const outstanding = (i) => d.balances?.[i] || 0;
  const idObj = (x) => ({ id: x.id });

  const chooser =
    students.length > 1 ? (
      <select
        aria-label="Learner"
        value={selectedStudent}
        onChange={(e) => setSelectedStudent(+e.target.value)}
      >
        {options(students).map(([i, n]) => (
          <option key={i} value={i}>
            {n} · #{i}
          </option>
        ))}
      </select>
    ) : null;

  const pdfBtn = (i) => (
    <Btn asChild>
      <a href={`/api/report/${i}`}>PDF</a>
    </Btn>
  );

  const uploads = (i, k) =>
    show("Upload document", <Upload s={i} kind={k} />);

  const book = (
    i,
    start = null,
    b = null,
    action = "book",
    female,
  ) => {
    if (action === "book" || action === "reschedule") {
      show(
        b ? `Reschedule Lesson #${b.id}` : "Schedule Lesson",
        <BookingWizardModal
          d={d}
          initialStudent={i || (staff ? enrolled[0]?.id : me.id)}
          initialStart={start}
          initialFemale={
            female ??
            b?.details?.female ??
            byId(people, i || selectedStudent)?.profile?.female ??
            false
          }
          existingBooking={b}
        />,
      );
      return;
    }
    form(
      action === "wait" ? "Join morning waitlist" : "Repeat daily lessons",
      action,
      [
        ...(staff ? [["student", options(enrolled)]] : []),
        "start:datetime-local:Start · IST",
        ...(action === "wait"
          ? []
          : [
              ["teacher?", options(teachers), "Preferred instructor"],
              "strict:checkbox:Require selected instructor",
              ["vehicle?", options(vehicles), "Required vehicle or simulator"],
              "pickup?",
            ]),
        "female:checkbox:Require female instructor",
        ...(action === "repeat" ? ["count:number:Consecutive days"] : []),
      ],
      {
        student: i || (staff ? enrolled[0]?.id : selectedStudent),
        kind: "Practical",
        start: start || `${today(1)}T08:00`,
        female:
          female ?? byId(people, i || selectedStudent)?.profile?.female ?? false,
        pickup: byId(people, i || selectedStudent)?.profile?.pickup || "",
        count: 1,
      },
      (r) => {
        show("Schedule updated", <Facts data={r} />);
      },
      "Confirm",
    );
  };

  const assess = (b) => {
    const skillList = (d.skills || []).filter(
      (k) =>
        byId(vehicles, b.vehicle)?.kind !== "Scooter" ||
        ![
          "Clutch control",
          "Gear shifting",
          "Parallel parking",
          "Reverse parking",
        ].includes(k),
    );
    form(
      "End lesson · rate 1–5",
      (p) =>
        run("lesson", {
          ...idObj(b),
          status: "Completed",
          ratings: Object.fromEntries(skillList.map((k) => [k, p[k]])),
          practised: p.practised,
          feedback: p.feedback,
          mistakes: p.mistakes,
          next: p.next,
          ready: p.ready,
          driver: p.driver,
        }),
      [
        ...skillList.map((k) => [k, [1, 2, 3, 4, 5], k]),
        "practised?:area:Skills practised today",
        "feedback:area",
        "mistakes?",
        "next:text:Next lesson",
        "ready:checkbox:Instructor confirms readiness",
        ["driver", ["Learner", "Instructor"]],
      ],
      { driver: "Learner" },
    );
  };

  const progressModal = (i) =>
    show(`${who(i)} · History`, <Progress lessons={bookings} s={i} />);

  const openBooking = (b) => {
    const can = staff || (teacher && b.teacher === me.id);
    show(
      `Lesson #${b.id}`,
      <div className="space-y-4">
        <Facts
          data={{
            learner: who(b.student),
            instructor: who(b.teacher),
            vehicle: car(b.vehicle),
            start: when(b.start),
            end: when(b.end),
            status: b.status,
            ...b.details,
          }}
        />
        <div className="row">
          <Btn
            onClick={() =>
              show(
                "Pickup · OpenStreetMap",
                <PickupMap
                  pickup={
                    b.details?.pickup || byId(people, b.student)?.profile?.pickup
                  }
                />,
              )
            }
          >
            Pickup map
          </Btn>
          {can && (
            <Btn onClick={() => progressModal(b.student)}>
              Previous assessments
            </Btn>
          )}
        </div>
        {LIVE_LESSON_STATUSES.includes(b.status) && (
          <div className="row">
            {b.status !== "In Progress" && (staff || student) && (
              <Btn
                onClick={() =>
                  book(b.student, b.start.slice(0, 16), b, "reschedule")
                }
              >
                Reschedule
              </Btn>
            )}
            {can && b.status === "In Progress" && (
              <>
                <Button onClick={() => assess(b)}>End lesson</Button>
                <Btn
                  onClick={() =>
                    form(
                      "Driver handover",
                      "handover",
                      [["driver", ["Learner", "Instructor"]]],
                      idObj(b),
                    )
                  }
                >
                  Handover
                </Btn>
              </>
            )}
            {can &&
              b.status !== "In Progress" &&
              ["Confirmed", "In Progress", "No Show"]
                .filter((k) => k !== b.status)
                .map((k) => (
                  <Btn
                    key={k}
                    onClick={() =>
                      confirm(`${k}?`, "lesson", { ...idObj(b), status: k })
                    }
                  >
                    {k === "Confirmed"
                      ? "Check in"
                      : k === "In Progress"
                        ? "Start lesson"
                        : k}
                  </Btn>
                ))}
            {b.status !== "In Progress" && staff && (
              <Btn
                onClick={() =>
                  form(
                    `Reassign Lesson #${b.id}`,
                    async (p) =>
                      adminReassignLesson(b.id, {
                        teacher: p.teacher ? Number(p.teacher) : null,
                        vehicle: p.vehicle ? Number(p.vehicle) : null,
                        reason: p.reason || "Reassigned by admin",
                      }),
                    [
                      ["teacher?", options(teachers), "Instructor"],
                      ...(b.kind !== "Theory"
                        ? [["vehicle?", options(vehicles), "Vehicle"]]
                        : []),
                      "reason?:text:Reason for reassignment",
                    ],
                    { teacher: b.teacher, vehicle: b.vehicle },
                    () => show("Reassigned", <p className="m-0">Lesson #{b.id} resources updated and notifications sent.</p>),
                    "Reassign",
                  )
                }
              >
                Reassign
              </Btn>
            )}
            {(can || student) && (
              <Btn
                variant="danger"
                onClick={() => {
                  const lateMins = settings?.late || 180;
                  const startsAt = Date.parse(b.start.includes("Z") ? b.start : `${b.start}+05:30`);
                  const minsLeft = Math.round((startsAt - Date.now()) / 60000);
                  const willConsume = !can && minsLeft < lateMins;
                  form(
                    willConsume
                      ? `Late cancellation (< ${lateMins / 60}h) — 1 credit will still count`
                      : `Cancel lesson #${b.id}`,
                    async (p) =>
                      cancelLessonApi(b.id, {
                        reason: p.reason || "Cancelled",
                        school_initiated: p.status === "School Cancelled",
                      }),
                    [
                      [
                        "status",
                        can ? ["School Cancelled", "Cancelled"] : ["Cancelled"],
                      ],
                      "reason",
                    ],
                    {
                      status: can ? "School Cancelled" : "Cancelled",
                      reason: "",
                    },
                    (r) =>
                      show(
                        "Cancellation recorded",
                        <p className="m-0">{r.message}</p>,
                      ),
                    willConsume ? "Cancel anyway (uses 1 credit)" : "Confirm cancellation",
                  );
                }}
              >
                Cancel lesson
              </Btn>
            )}
          </div>
        )}
      </div>,
    );
  };

  const outage = (i, a = "breakdown", instant = false) => {
    const p = {
      id: i,
      start: `${today(instant ? 1 : 0)}T00:00`,
      end: `${today(3)}T00:00`,
    };
    const done = (r) =>
      show(
        "Recovery summary",
        <div className="space-y-4">
          <MiniCards
            items={{
              Affected: r.affected,
              Recovered: r.recovered,
              Unresolved: r.unresolved,
              Alerts: r.notifications,
            }}
          />
          <Facts data={r} />
        </div>,
      );
    if (instant) {
      confirm(`Trigger ${a} for the next two days?`, a, p, done);
    } else {
      form(
        `Report ${a}`,
        a,
        ["start:datetime-local", "end:datetime-local"],
        p,
        done,
        "Run recovery",
      );
    }
  };

  const shiftFields = [
    "from:number:Shift start hour",
    "to:number:Shift end hour",
    "skills:skills:Qualifications",
    "rate:number:Hourly rate INR",
    "female:checkbox:Female instructor",
  ];

  const account = (role) =>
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

  const vehicleFields = [
    "model",
    "transmission",
    "fuel",
    "km:number:Odometer km",
    "insurance:date",
    "pollution?:date",
    "lastService?:date",
    "service:date:Next service",
  ];

  const addVehicle = () =>
    form("Register vehicle", "vehicle", [
      "name",
      "registration",
      ["kind", ["Car", "Scooter", "Simulator"]],
      ...vehicleFields,
    ]);

  const addEnquiry = () =>
    form(
      "Add enquiry",
      "enquiry",
      [
        ...leadFields(courses),
        ["source", ["Walk-in", "Phone", "WhatsApp", "Website", "Referral"]],
        "licence?",
        "vehicleType?",
        "preference?",
        "trial:checkbox:Trial requested",
        "follow?:date",
        [
          "assigned?",
          options(people.filter((x) => ["Office", "Owner"].includes(x.role))),
        ],
      ],
      { source: "Phone" },
    );

  const leadActions = (e) =>
    e.student ? (
      <Btn onClick={() => show("Learner", <Facts data={byId(people, e.student)} />)}>
        Profile
      </Btn>
    ) : (
      <>
        <Btn
          onClick={() =>
            form(
              "Update enquiry",
              "lead",
              [
                [
                  "status",
                  [
                    "New",
                    "Contacted",
                    "Follow-up Scheduled",
                    "Trial Scheduled",
                    "Trial Completed",
                    "Interested",
                    "Lost",
                  ],
                ],
                "follow?:date",
                "notes?:area",
                "assigned?",
              ],
              { ...idObj(e), ...e.details, status: e.status },
            )
          }
        >
          Update
        </Btn>
        <Btn
          onClick={() =>
            form(
              "Enquiry assistant",
              async (p) => draftEnquiryReply(e.id, Boolean(p.hindi)),
              ["hindi:checkbox:Hindi reply"],
              {},
              outcome,
              "Draft reply",
            )
          }
        >
          Draft
        </Btn>
        {["trial", "convert"].map((a) => (
          <Btn
            key={a}
            onClick={() =>
              form(
                `${e.name} · ${a}`,
                a,
                [
                  ...(!e.email ? ["email:email"] : []),
                  ...(!e.details?.trialStudent
                    ? ["password:password:Initial password · 10+ characters"]
                    : []),
                  ...(a === "trial" ? ["start:datetime-local"] : []),
                ],
                idObj(e),
                outcome,
              )
            }
          >
            {a === "trial" ? "Trial" : "Convert"}
          </Btn>
        ))}
      </>
    );

  const postTransaction = (kind, i = selectedStudent) =>
    form(
      `${kind} · INR`,
      "transaction",
      [
        ...(kind === "Payroll"
          ? [["teacher", options(teachers)], "day:date", "adjustment?:number"]
          : ["Fuel", "Maintenance"].includes(kind)
            ? [
                ["vehicle", options(vehicles)],
                "km:number",
                ...(kind === "Fuel" ? ["litres:number"] : []),
              ]
            : kind === "Expense"
              ? []
              : [["student", options(enrolled)]]),
        ...(kind === "Payroll"
          ? []
          : [
              kind === "Extra" ? "count:number" : "amount:number",
              "reference:text:Unique transaction reference",
            ]),
        ["method", ["Cash", "UPI", "Card", "Local demo"]],
        "note?",
      ],
      {
        kind,
        student: i,
        teacher: i,
        vehicle: i,
        method: "UPI",
        reference: kind === "Payroll" ? "Wage" : undefined,
      },
      outcome,
    );

  const updateLicence = (x, extra = {}) =>
    form(
      "Simulated RTO · review fields",
      "licence",
      [
        ["status", RTO_STATUSES],
        "holder?",
        "number?",
        "dob?:date",
        "issued?:date",
        "expiry?:date",
      ],
      { ...x, ...x.details, ...extra },
      undefined,
      "Confirm manually",
    );

  const coachModal = (i) =>
    show(`${who(i)} · Driving coach`, <Coach s={i} />);

  const docsModal = (i) =>
    show(
      "Private documents",
      <div className="space-y-3">
        <Btn onClick={() => uploads(i)}>Upload</Btn>
        {(d.documents || [])
          .filter((x) => x.owner === i)
          .map((x) => (
            <div key={x.id} className="row section">
              <a href={`/api/files/${x.id}`}>
                {x.kind} #{x.id}
              </a>
              <Badge>{x.status}</Badge>
              <small>{x.reviewer ? who(x.reviewer) : ""}</small>
              {staff && (
                <>
                  <Btn
                    onClick={() =>
                      form(
                        "Review document",
                        "verify",
                        [["status", ["Verified", "Rejected"]]],
                        idObj(x),
                      )
                    }
                  >
                    Verify
                  </Btn>
                  <Btn
                    disabled={!d.gemini || !pack(i)}
                    onClick={() =>
                      form(
                        "Send to Gemini for OCR? This does not verify authenticity.",
                        async () => extractDocumentOCR(x.id),
                        [],
                        {},
                        (r) =>
                          updateLicence(
                            (d.licences || []).find((l) => l.student === i),
                            r,
                          ),
                        "Extract",
                      )
                    }
                  >
                    {d.gemini ? "OCR" : "OCR unavailable"}
                  </Btn>
                </>
              )}
            </div>
          ))}
      </div>,
    );

  const myBookings = bookings
    .filter((x) => !teacher || x.teacher === me.id)
    .sort((a, b) => a.start.localeCompare(b.start));
  const nowIstIso = new Date(Date.now() + 19800000).toISOString().slice(0, 19);
  const upcoming = myBookings.filter(
    (x) => LIVE_LESSON_STATUSES.includes(x.status) && x.end >= nowIstIso,
  );

  const bookingGrid = (items) => (
    <DataGrid
      rows={items.map((b) => ({
        ...b,
        learner: who(b.student),
        instructor: who(b.teacher),
        vehicleName: car(b.vehicle),
      }))}
      cols={{
        Start: (x) => when(x.start),
        Learner: "learner",
        Instructor: "instructor",
        Vehicle: "vehicleName",
        Type: "kind",
        Status: (x) => (
          <Badge>
            {x.details?.needsReview || x.details?.trainingVehicleReview
              ? "Review required"
              : x.status}
          </Badge>
        ),
      }}
      actions={(x) => <Btn onClick={() => openBooking(x)}>Open</Btn>}
    />
  );

  const upcomingPanel = (
    <section className="panel">
      <div className="between">
        <h3>Up next</h3>
        <Link href="/app/Schedule">Calendar ↗</Link>
      </div>
      {upcoming.slice(0, 4).map((b) => (
        <button
          key={b.id}
          type="button"
          className="event"
          onClick={() => openBooking(b)}
        >
          <b>
            {b.start.slice(11, 16)}
            <small>{b.start.slice(5, 10)}</small>
          </b>
          <span>
            {who(b.student)}
            <small>
              {who(b.teacher)} · {car(b.vehicle)}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {!upcoming.length && <p className="mb-0">No upcoming lessons</p>}
    </section>
  );

  const quickActions = [
    ["Add student", () => account("Student")],
    ["Add enquiry", addEnquiry],
    ["Schedule lesson", () => book()],
    ["Record payment", () => postTransaction("Payment")],
    ...(owner
      ? [
          ["Add instructor", () => account("Instructor")],
          ["Add vehicle", addVehicle],
          [
            "Report breakdown",
            () =>
              form(
                "Select vehicle",
                async (p) => p,
                [["vehicle", options(vehicles)]],
                {},
                (p) => outage(p.vehicle),
              ),
          ],
          ["Generate report", () => navigateSection("Analytics")],
        ]
      : []),
  ];

  const openStudentProfile = (studentId) => {
    if (!studentId) return;
    show(
      `${who(studentId)} · Student Profile`,
      <UnifiedStudentProfile
        studentId={studentId}
        d={d}
        onBookLesson={(sid) => book(sid)}
        onAssessLesson={assess}
        onUploadDoc={uploads}
        onCollectPayment={(sid) => postTransaction("Payment", sid)}
      />,
    );
  };

  const TabBar = ({ mod, tabs, activeTab }) => (
    <div
      className="flex flex-wrap gap-1.5 border-b border-[var(--line)] pb-2.5 mb-4"
      role="tablist"
    >
      {tabs.map(([id, label]) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setTab(mod, id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              active
                ? "bg-[var(--blue)] text-white"
                : "text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--ink)]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );

  function renderSectionByKey(sectionKey) {
    switch (sectionKey) {
      case "Available Vehicles & Instructors":
        return <AvailableResourcesPanel d={d} />;

      case "AI Assistant":
        return <AIAssistantPanel />;

      case "Courses":
        return (
          <CoursesPanel
            d={d}
            active={pack(selectedStudent)}
            docs={docsModal}
            credits={credits}
          />
        );

      case "Overview":
        return (
          <>
            {staff ? (
              <>
                <div className="row quick">
                  {quickActions
                    .filter(([name]) => name !== "Schedule lesson")
                    .map(([name, fn]) => (
                      <Btn key={name} onClick={fn}>
                        <Plus />
                        {name}
                      </Btn>
                    ))}
                </div>
                {owner ? (
                  <Insights side={upcomingPanel} />
                ) : (
                  <>
                    <Cards
                      items={{
                        Enquiries: (d.leads || []).length,
                        Learners: students.length,
                        Waitlist: (d.queue || []).filter(
                          (x) => x.status === "Waiting",
                        ).length,
                        "Upcoming lessons": upcoming.length,
                      }}
                    />
                    {upcomingPanel}
                  </>
                )}
              </>
            ) : (
              <>
                {chooser}
                <Cards
                  items={
                    teacher
                      ? {
                          "Today’s lessons": myBookings.filter((x) =>
                            x.start.startsWith(today()),
                          ).length,
                          "Upcoming lessons": upcoming.length,
                          "Teaching minutes": myBookings.reduce(
                            (a, x) => a + (x.details?.minutes || 0),
                            0,
                          ),
                          "Assigned learners": students.length,
                        }
                      : {
                          "Practical left": credits(selectedStudent),
                          "Theory left": credits(selectedStudent, "Theory"),
                          "Simulator left": credits(
                            selectedStudent,
                            "Simulator",
                          ),
                          "Balance INR": outstanding(selectedStudent),
                        }
                  }
                />
                <div className="split">
                  {upcomingPanel}
                  <div className="panel space-y-3">
                    <h3>
                      {teacher
                        ? "Instructor tools"
                        : pack(selectedStudent)?.name || "Choose your course"}
                    </h3>
                    <p className="m-0">
                      {teacher
                        ? "Open a lesson for attendance and assessment."
                        : student && !pack(selectedStudent)
                          ? "Browse courses, choose a payment plan and complete enrollment."
                          : "Review instructor feedback and practice results."}
                    </p>
                    <div className="row">
                      {student && !pack(selectedStudent) ? (
                        <Button onClick={() => navigateSection("Courses")}>
                          Buy Course
                        </Button>
                      ) : teacher ? (
                        <Btn onClick={() => outage(me.id, "absence")}>
                          Report leave
                        </Btn>
                      ) : (
                        <Btn
                          disabled={!pack(selectedStudent)}
                          onClick={() => coachModal(selectedStudent)}
                        >
                          <Sparkles />
                          Driving coach
                        </Btn>
                      )}
                      {student && (
                        <Btn onClick={() => docsModal(selectedStudent)}>
                          My documents
                        </Btn>
                      )}
                      <Button onClick={() => navigateSection("Progress")}>
                        Progress
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
            <h3>Today’s schedule</h3>
            {bookingGrid(myBookings.filter((x) => x.start.startsWith(today())))}
          </>
        );

      case "Enquiries": {
        const leads = d.leads || [];
        const uniqueStatuses = [...new Set(leads.map((x) => x.status))];
        return (
          <>
            <div className="row">
              <Button onClick={addEnquiry}>Add enquiry</Button>
              <Btn onClick={() => setBoard(!board)}>
                {board ? "Table" : "Kanban"}
              </Btn>
              <select
                aria-label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                {uniqueStatuses.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>
            {board ? (
              <div className="strip">
                {uniqueStatuses.map((k) => (
                  <div key={k}>
                    <h3>{k}</h3>
                    {leads
                      .filter((x) => x.status === k)
                      .map((x) => (
                        <article className="panel" key={x.id}>
                          <b>{x.name}</b>
                          <p>{x.phone}</p>
                          <div className="row">{leadActions(x)}</div>
                        </article>
                      ))}
                  </div>
                ))}
              </div>
            ) : (
              <DataGrid
                rows={leads.filter(
                  (x) => !statusFilter || x.status === statusFilter,
                )}
                cols={{
                  Name: (x) => (
                    <button
                      type="button"
                      className="font-semibold text-[var(--blue)] hover:underline"
                      onClick={() => outcome(x)}
                    >
                      {x.name}
                    </button>
                  ),
                  Phone: "phone",
                  Course: (x) => byId(courses, x.course)?.name || "—",
                  Source: "source",
                  Status: (x) => <Badge>{x.status}</Badge>,
                  Follow: (x) => x.details?.follow,
                }}
                actions={leadActions}
              />
            )}
          </>
        );
      }

      case "Learners":
        return (
          <>
            <div className="row">
              <Button onClick={() => account("Student")}>Add student</Button>
              <Btn onClick={() => account("Parent")}>Add parent</Btn>
              <Btn
                onClick={() =>
                  form("Link guardian", "link", [
                    [
                      "parent",
                      options(people.filter((x) => x.role === "Parent")),
                    ],
                    ["student", options(students)],
                  ])
                }
              >
                Link guardian
              </Btn>
            </div>
            <DataGrid
              rows={students}
              cols={{
                ID: "id",
                Learner: (x) => (
                  <button
                    type="button"
                    onClick={() => openStudentProfile(x.id)}
                    className="font-semibold text-[var(--blue)] hover:underline text-left"
                  >
                    {x.name}
                  </button>
                ),
                Phone: "phone",
                Course: (x) => pack(x.id)?.name || "Not enrolled",
                Left: (x) => credits(x.id),
                Balance: (x) => inr(outstanding(x.id)),
              }}
              actions={(x) => (
                <>
                  <Btn onClick={() => openStudentProfile(x.id)}>Profile</Btn>
                  <Btn onClick={() => docsModal(x.id)}>Files</Btn>
                  {pack(x.id) ? (
                    <>
                      <Btn onClick={() => book(x.id)}>Book</Btn>
                      <Btn onClick={() => coachModal(x.id)}>Coach</Btn>
                      {pdfBtn(x.id)}
                    </>
                  ) : (
                    <Btn
                      onClick={() =>
                        form(
                          "Enrol",
                          "enroll",
                          [["course", options(courses)], "count:number"],
                          { student: x.id, count: 1 },
                        )
                      }
                    >
                      Enrol
                    </Btn>
                  )}
                </>
              )}
            />
          </>
        );

      case "Schedule": {
        if (student && !pack(selectedStudent) && !myBookings.length) {
          return (
            <section className="panel space-y-3">
              <p className="m-0">Enrol in a course to see available lessons.</p>
              <Button onClick={() => navigateSection("Courses")}>
                Explore courses
              </Button>
            </section>
          );
        }
        const filteredBookings = myBookings.filter(
          (b) =>
            (!schedStudent || b.student === Number(schedStudent)) &&
            (!schedTeacher || b.teacher === Number(schedTeacher)) &&
            (!schedVehicle || b.vehicle === Number(schedVehicle)) &&
            (!schedStatus || b.status === schedStatus),
        );
        return (
          <>
            {student && pack(selectedStudent) && (
              <Availability me={me} book={book} />
            )}
            <div className="row">
              {(staff || student) && (
                <>
                  <Button onClick={() => book()}>
                    <Plus />
                    Schedule lesson
                  </Button>
                  <Btn
                    onClick={() =>
                      book(selectedStudent, undefined, undefined, "repeat")
                    }
                  >
                    Repeat daily
                  </Btn>
                  <Btn
                    onClick={() =>
                      book(selectedStudent, undefined, undefined, "wait")
                    }
                  >
                    Join waitlist
                  </Btn>
                </>
              )}
              {staff && (
                <Btn
                  onClick={() =>
                    confirm(
                      "Allocate waiting learners within 135 min of requested time?",
                      "batch",
                      {},
                      outcome,
                    )
                  }
                >
                  Optimize waitlist (
                  {(d.queue || []).filter((x) => x.status === "Waiting").length})
                </Btn>
              )}
              <Btn onClick={() => setBoard(!board)}>
                {board ? "Calendar" : "Lesson history"}
              </Btn>
            </div>
            {staff && (
              <details className="panel">
                <summary className="cursor-pointer text-xs font-semibold text-[var(--ink)]">
                  Filters{" "}
                  {(schedStudent || schedTeacher || schedVehicle || schedStatus)
                    ? "(Active)"
                    : ""}
                </summary>
                <div className="row filters mt-3">
                  <select
                    aria-label="Filter by learner"
                    value={schedStudent}
                    onChange={(e) => setSchedStudent(e.target.value)}
                  >
                    <option value="">All learners</option>
                    {enrolled.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by instructor"
                    value={schedTeacher}
                    onChange={(e) => setSchedTeacher(e.target.value)}
                  >
                    <option value="">All instructors</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by vehicle"
                    value={schedVehicle}
                    onChange={(e) => setSchedVehicle(e.target.value)}
                  >
                    <option value="">All vehicles</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={schedStatus}
                    onChange={(e) => setSchedStatus(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    {[
                      "Scheduled",
                      "Confirmed",
                      "In Progress",
                      "Completed",
                      "Cancelled",
                      "Late Cancelled",
                      "School Cancelled",
                      "No Show",
                    ].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {(schedStudent || schedTeacher || schedVehicle || schedStatus) && (
                    <Btn
                      onClick={() => {
                        setSchedStudent("");
                        setSchedTeacher("");
                        setSchedVehicle("");
                        setSchedStatus("");
                      }}
                    >
                      Clear filters
                    </Btn>
                  )}
                </div>
              </details>
            )}
            {board ? (
              bookingGrid([...filteredBookings].reverse())
            ) : (
              <Calendar
                bookings={filteredBookings}
                who={who}
                open={openBooking}
                book={staff || student ? book : null}
              />
            )}
          </>
        );
      }

      case "Team":
        return (
          <>
            {owner && (
              <div className="row">
                {["Instructor", "Office"].map((r) => (
                  <Btn key={r} onClick={() => account(r)}>
                    Add {r}
                  </Btn>
                ))}
              </div>
            )}
            <DataGrid
              rows={people.filter(
                (x) => !["Student", "Parent"].includes(x.role),
              )}
              cols={{
                Name: "name",
                Role: "role",
                Shift: (x) =>
                  x.profile?.from
                    ? `${x.profile.from} – ${x.profile.to}`
                    : "—",
                Skills: (x) => x.profile?.skills?.join(", "),
              }}
              actions={(x) =>
                x.role === "Instructor" && (
                  <>
                    <Btn onClick={() => outage(x.id, "absence")}>Leave</Btn>
                    {owner && (
                      <Btn
                        onClick={() =>
                          form("Edit shift", "shift", shiftFields, {
                            ...idObj(x),
                            role: x.role,
                            ...x.profile,
                          })
                        }
                      >
                        Edit shift
                      </Btn>
                    )}
                  </>
                )
              }
            />
          </>
        );

      case "Fleet": {
        const nowIsoFull = new Date(Date.now() + 19800000).toISOString();
        return (
          <>
            {staff && (
              <div className="row">
                <Button onClick={addVehicle}>Add vehicle</Button>
                <Btn
                  onClick={() =>
                    form(
                      "Trace fine",
                      "fine",
                      [
                        ["vehicle", options(vehicles)],
                        "start:datetime-local:Violation time",
                        "location",
                        "amount:number",
                      ],
                      {},
                      outcome,
                    )
                  }
                >
                  Trace fine
                </Btn>
              </div>
            )}
            <DataGrid
              rows={vehicles}
              cols={{
                Vehicle: "name",
                Registration: "registration",
                Type: "kind",
                Status: (x) => (
                  <Badge>
                    {(d.outages || []).find(
                      (o) =>
                        o.vehicle === x.id &&
                        o.start <= nowIsoFull &&
                        o.end > nowIsoFull,
                    )?.reason || x.status}
                  </Badge>
                ),
                Health: (x) =>
                  teacher
                    ? "—"
                    : [
                          x.details?.insurance,
                          x.details?.service,
                          x.details?.pollution,
                        ].some((y) => y && y <= today(7))
                      ? "Review due dates"
                      : "No date alert",
              }}
              actions={(x) => (
                <>
                  <Btn onClick={() => outage(x.id)}>Breakdown</Btn>
                  {staff && (
                    <>
                      <Btn onClick={() => outage(x.id, "maintenance")}>
                        Service
                      </Btn>
                      <Btn
                        onClick={() =>
                          form("Vehicle details", "vehicle", vehicleFields, {
                            ...idObj(x),
                            ...x.details,
                          })
                        }
                      >
                        Edit
                      </Btn>
                      <Btn onClick={() => uploads(me.id, `Vehicle-${x.id}`)}>
                        Files
                      </Btn>
                    </>
                  )}
                </>
              )}
            />
            {staff && (
              <>
                <details>
                  <summary>Vehicle documents and fine evidence</summary>
                  {(d.assets || []).map((x) => (
                    <div key={x.id} className="mt-2">
                      <a href={`/api/files/${x.id}`}>
                        #{x.id} · {x.kind}
                      </a>
                    </div>
                  ))}
                </details>
                <h3>Outages &amp; leave</h3>
                <DataGrid
                  rows={d.outages || []}
                  cols={{
                    Resource: (x) =>
                      x.vehicle ? car(x.vehicle) : who(x.teacher),
                    From: "start",
                    Until: "end",
                    Reason: "reason",
                  }}
                />
                <h3>Fines · responsibility requires verification</h3>
                <DataGrid
                  rows={d.fines || []}
                  cols={{
                    ID: "id",
                    Vehicle: (x) => car(x.vehicle),
                    Location: "location",
                    Amount: (x) => inr(x.amount),
                    Session: "booking",
                    Status: (x) => x.details?.status,
                  }}
                  actions={(x) => (
                    <>
                      <Btn
                        onClick={() => outcome(byId(bookings, x.booking) || x)}
                      >
                        Trace
                      </Btn>
                      <Btn onClick={() => uploads(me.id, `Fine-${x.id}`)}>
                        Evidence
                      </Btn>
                      <Btn
                        onClick={() =>
                          form(
                            "Manual investigation",
                            "investigate",
                            [
                              "driver",
                              "status",
                              "paid:checkbox",
                              "evidence?:number:Evidence file ID",
                            ],
                            idObj(x),
                          )
                        }
                      >
                        Verify
                      </Btn>
                    </>
                  )}
                />
              </>
            )}
          </>
        );
      }

      case "Progress":
        return (
          <>
            {chooser}
            <div className="row">
              <Btn
                disabled={!pack(selectedStudent)}
                onClick={() => coachModal(selectedStudent)}
              >
                Driving coach
              </Btn>
              {pack(selectedStudent) && (
                <Badge>
                  {credits(selectedStudent)} practical lessons remaining
                </Badge>
              )}
            </div>
            <Progress lessons={bookings} s={selectedStudent} />
            <h3>Entitlement ledger</h3>
            <DataGrid
              rows={ledger.filter((x) => x.student === selectedStudent)}
              cols={{
                Component: "kind",
                Event: "reason",
                Available: "available",
                Reserved: "reserved",
                Consumed: "consumed",
              }}
            />
          </>
        );

      case "Practice":
        return (
          <>
            <p className="m-0">
              Original classroom practice · not an official exam.
            </p>
            {student && (
              <div className="row">
                {["Practice", "Exam"].map((mode) => (
                  <Button
                    key={mode}
                    onClick={() =>
                      confirm(`Start ${mode}?`, "quiz", { mode }, (r) =>
                        show(mode, <Quiz test={{ ...r, mode }} />),
                      )
                    }
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            )}
            {owner && (
              <>
                <Btn
                  onClick={() =>
                    form("New question", "question", [
                      "topic",
                      "question",
                      "first",
                      "second",
                      [
                        "answer",
                        [
                          [0, "First"],
                          [1, "Second"],
                        ],
                      ],
                      "explanation",
                    ])
                  }
                >
                  Add question
                </Btn>
                <DataGrid
                  rows={(d.questions || []).filter((x) => x.active)}
                  cols={{ Topic: "topic", Question: "question" }}
                  actions={(x) => (
                    <Btn
                      onClick={() =>
                        confirm("Retire question?", "question", idObj(x))
                      }
                    >
                      Retire
                    </Btn>
                  )}
                />
              </>
            )}
            <DataGrid
              rows={[...(d.attempts || [])].reverse()}
              cols={{
                Learner: (x) => who(x.student),
                Date: "created",
                Mode: "mode",
                "Score %": "score",
              }}
              actions={(x) => (
                <Btn onClick={() => outcome(x.results)}>Review</Btn>
              )}
            />
          </>
        );

      case "Licences":
        return (
          <>
            <p className="m-0">
              Simulated RTO · school records only. No government connection.
            </p>
            {student && (
              <Btn onClick={() => docsModal(selectedStudent)}>
                Upload documents
              </Btn>
            )}
            <DataGrid
              rows={d.licences || []}
              cols={{
                Learner: (x) => who(x.student),
                Stage: (x) => (
                  <>
                    <Badge>{x.status}</Badge>
                    <progress
                      max={RTO_STATUSES.length}
                      value={RTO_STATUSES.indexOf(x.status) + 1}
                    />
                  </>
                ),
                Issued: "issued",
                Expiry: "expiry",
                Days: (x) =>
                  x.expiry
                    ? Math.round(
                        (Date.parse(x.expiry) - Date.parse(today())) / 86400000,
                      )
                    : "—",
              }}
              actions={(x) =>
                staff ? (
                  <>
                    <Btn onClick={() => updateLicence(x)}>Update</Btn>
                    <Btn onClick={() => docsModal(x.student)}>Checklist</Btn>
                    <Btn onClick={() => book(x.student)}>Book</Btn>
                  </>
                ) : (
                  <>
                    <Btn onClick={() => outcome(x)}>Details</Btn>
                    {student &&
                      ["Driving Test Passed", "Licence Completed"].includes(
                        x.status,
                      ) &&
                      !x.details?.review && (
                        <Button
                          onClick={() =>
                            form(
                              "Share your course review",
                              async (p) =>
                                submitCourseReview({
                                  rating: Number(p.rating),
                                  comment: p.comment,
                                }),
                              [
                                ["rating", [5, 4, 3, 2, 1], "Rating (1–5)"],
                                "comment:area:Your review",
                              ],
                              { rating: 5 },
                              () =>
                                show(
                                  "Thank you!",
                                  <p className="m-0">
                                    Your review has been saved. Consider our
                                    Refresher course whenever you want extra
                                    practice!
                                  </p>,
                                ),
                              "Submit review",
                            )
                          }
                        >
                          Leave review
                        </Button>
                      )}
                  </>
                )
              }
            />
            {staff && (
              <details>
                <summary>Application timeline</summary>
                <DataGrid
                  rows={(d.history || []).filter(
                    (x) => x.event === "licence.updated",
                  )}
                  cols={{
                    Date: "created",
                    Learner: (x) => who(x.details?.student),
                    Status: (x) => x.details?.status,
                  }}
                />
              </details>
            )}
            <h3>Test attempts</h3>
            <DataGrid
              rows={d.tests || []}
              cols={{
                Booking: "booking",
                Learner: (x) => who(byId(bookings, x.booking)?.student),
                Result: "result",
              }}
              actions={(x) =>
                staff &&
                x.result === "Pending" && (
                  <Btn
                    onClick={() =>
                      form(
                        "Test result",
                        "result",
                        [["result", ["Passed", "Failed"]]],
                        idObj(x),
                      )
                    }
                  >
                    Result
                  </Btn>
                )
              }
            />
          </>
        );

      case "Finance":
      case "Payroll": {
        const pay = page === "Payroll";
        const kinds = pay
          ? ["Payroll"]
          : [
              "Payment",
              "Extra",
              "Government",
              "Assistance",
              "Fuel",
              "Maintenance",
              ...(owner ? ["Refund", "Discount", "Expense"] : []),
            ];
        return (
          <>
            {staff && !pay && <OrdersTable d={d} who={who} />}
            {student && !pack(selectedStudent) && (
              <Button onClick={() => navigateSection("Courses")}>
                View courses &amp; orders
              </Button>
            )}
            {staff && (
              <div className="row">
                {kinds.map((k) => (
                  <Btn
                    key={k}
                    disabled={pay && !teachers.length}
                    onClick={() =>
                      postTransaction(
                        k,
                        pay ? teachers[0]?.id : selectedStudent,
                      )
                    }
                  >
                    {k}
                  </Btn>
                ))}
              </div>
            )}
            {pay ? (
              <DataGrid
                rows={teacher ? [me] : teachers}
                cols={{
                  Instructor: "name",
                  "Rate INR": (x) => inr(x.profile?.rate),
                  ...Object.fromEntries(
                    ["Daily", "Weekly", "Monthly"].map((k) => [
                      k,
                      (x) => d.earnings?.[x.id]?.[k],
                    ]),
                  ),
                }}
                actions={(x) => pdfBtn(x.id)}
              />
            ) : (
              <>
                <div className="row">
                  {d.razor && student && (
                    <Button onClick={openRazorpayCheckout}>
                      Pay balance in test mode
                    </Button>
                  )}
                  <small>
                    {d.razor
                      ? "Razorpay test mode"
                      : "Local demo payments · no money moves"}
                  </small>
                </div>
                <DataGrid
                  rows={enrolled}
                  cols={{
                    Learner: "name",
                    Course: (x) => pack(x.id)?.name,
                    Outstanding: (x) => inr(outstanding(x.id)),
                  }}
                  actions={(x) => (
                    <>
                      {pdfBtn(x.id)}
                      {staff && (
                        <Btn onClick={() => postTransaction("Payment", x.id)}>
                          Record payment
                        </Btn>
                      )}
                    </>
                  )}
                />
              </>
            )}
            <h3>Transaction history</h3>
            <DataGrid
              rows={[...transactions]
                .reverse()
                .filter((x) =>
                  pay ? x.kind === "Payroll" : x.kind !== "Payroll",
                )}
              cols={{
                Date: (x) => when(x.created),
                Type: "kind",
                Account: (x) =>
                  x.vehicle ? car(x.vehicle) : who(x.student || x.teacher),
                Reference: "reference",
                Amount: (x) => inr(x.amount),
                Method: "method",
              }}
              actions={(x) =>
                x.student ? (
                  <a href={`/api/report/${x.student}?through=${x.id}`}>
                    Invoice
                  </a>
                ) : (
                  <Btn onClick={() => outcome(x)}>View</Btn>
                )
              }
            />
          </>
        );
      }

      case "Analytics":
        return <Insights full />;

      case "Settings":
        return (
          <>
            <div className="row">
              <Btn
                onClick={() =>
                  form(
                    "School policies",
                    "settings",
                    [
                      "open:number",
                      "close:number",
                      "late:number:Late window minutes",
                      "buffer:number:Travel buffer minutes",
                      "extra:number:Extra lesson INR",
                      "expiry:number:Expiry alerts days",
                      "tax:number:Tax %",
                      "threshold:number:Safety threshold",
                      "skillWeight:number",
                      "mockWeight:number",
                      "completionWeight:number",
                      "noShow:checkbox:Consume no-show",
                    ],
                    {
                      ...settings,
                      skillWeight: settings?.weights?.[0],
                      mockWeight: settings?.weights?.[1],
                      completionWeight: settings?.weights?.[2],
                    },
                  )
                }
              >
                School policies
              </Btn>
            </div>
            <h3>Courses</h3>
            <DataGrid
              rows={courses}
              cols={{
                Course: "name",
                Fee: (x) => inr(x.price),
                Minutes: "minutes",
              }}
              actions={(x) => (
                <Btn
                  onClick={() =>
                    form(
                      x.name,
                      "course",
                      [
                        "price:number",
                        "minutes:number",
                        ...Object.keys(x.credits || {}).map((k) => `${k}:number`),
                      ],
                      { ...x, ...x.credits },
                    )
                  }
                >
                  Configure
                </Btn>
              )}
            />
            <h3>Users</h3>
            <DataGrid
              rows={people}
              cols={{
                Name: "name",
                Email: "email",
                Role: "role",
                ID: "id",
                Active: (x) => (
                  <Badge>{x.active ? "Active" : "Inactive"}</Badge>
                ),
              }}
              actions={(x) => (
                <>
                  <Btn disabled={!x.active} onClick={() => openRecoveryCode(x)}>
                    Issue reset code
                  </Btn>
                  <Btn
                    onClick={() =>
                      confirm("Change account status?", "activate", idObj(x))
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
                        idObj(x),
                      )
                    }
                  >
                    Reset password
                  </Btn>
                </>
              )}
            />
          </>
        );

      case "History":
        return (
          <DataGrid
            rows={d.history || []}
            cols={{
              Date: "created",
              Actor: (x) => who(x.actor),
              Event: "event",
              Target: "target",
            }}
            actions={(x) => (
              <Btn onClick={() => outcome(x.details)}>Details</Btn>
            )}
          />
        );

      case "Inbox":
        return (
          <>
            <div className="row">
              <Btn onClick={() => confirm("Mark all read?", "read")}>
                Mark all read
              </Btn>
            </div>
            <DataGrid
              rows={[...(d.notices || [])].reverse()}
              cols={{
                Date: "created",
                Message: "message",
                Delivery: "delivery",
                Status: (x) => (x.seen ? "Read" : "New"),
              }}
            />
          </>
        );

      case "Demo Center": {
        const rahul = students.find(
          (x) => x.email === "student1@drivora.test",
        )?.id;
        const car7 = vehicles.find((x) => x.name === "Car 7")?.id;
        const tasks = [
          ["A · Trial request", () => navigateSection("Enquiries")],
          ["B · Rahul’s coach", () => coachModal(rahul)],
          [
            "C · Optimize morning batch",
            () => confirm("Allocate waitlist?", "batch", {}, outcome),
          ],
          [
            "Conflict check",
            () =>
              form(
                "Conflict · Car 7 at 06:00",
                "book",
                ["start:datetime-local"],
                {
                  student: rahul,
                  vehicle: car7,
                  start: `${today(1)}T06:00`,
                },
                outcome,
                "Check and book",
              ),
          ],
          ["D · Car 7 breakdown", () => outage(car7, "breakdown", true)],
          [
            "Instructor sick leave",
            () => outage(teachers[0]?.id, "absence", true),
          ],
          ["E · Expiring licence", () => navigateSection("Licences")],
          ["F · Half paid", () => postTransaction("Payment", rahul)],
          [
            "G · Trace a fine",
            () =>
              form(
                "Trace historical lesson",
                "fine",
                [
                  ["vehicle", options(vehicles)],
                  "start:datetime-local",
                  "location",
                  "amount:number",
                ],
                {
                  vehicle: vehicles[0]?.id,
                  start: `${today(-1)}T07:15`,
                  location: "Baner",
                  amount: 500,
                },
                outcome,
              ),
          ],
          ["Business analytics", () => navigateSection("Analytics")],
          [
            "Restore demo data",
            () =>
              form(
                "Erase demo changes · type RESTORE",
                "reset",
                ["confirm"],
                {},
                () => {
                  if (typeof window !== "undefined") {
                    window.location.replace("/login");
                  }
                },
              ),
          ],
        ];
        return (
          <>
            <p className="m-0">
              Synthetic records · changes persist until restored. Restore
              between recovery scenarios.
            </p>
            <div className="quad">
              {tasks.map(([k, fn]) => (
                <button
                  type="button"
                  className="panel between hover:border-[var(--blue)]"
                  key={k}
                  onClick={fn}
                >
                  <span className="font-semibold">{k}</span>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </>
        );
      }

      default:
        return (
          <section className="panel space-y-3">
            <p className="m-0">Section not available for your role.</p>
            <Btn asChild>
              <Link href="/app">Return to dashboard</Link>
            </Btn>
          </section>
        );
    }
  }

  function renderModuleContent() {
    switch (activeModule) {
      case "Dashboard":
      case "Home":
      case "Today's Lessons": {
        if (student && resolved.tab === "courses") {
          return renderSectionByKey("Courses");
        }
        if (teacher) {
          const tab = getTab("Today's Lessons", "home");
          return (
            <>
              <TabBar
                mod="Today's Lessons"
                activeTab={tab}
                tabs={[
                  ["home", "Today's Lessons"],
                  ["payroll", "My Payroll"],
                ]}
              />
              {tab === "payroll" ? (
                renderSectionByKey("Payroll")
              ) : (
                <DashboardHome
                  d={d}
                  selectedStudent={selectedStudent}
                  chooser={chooser}
                  onNavigate={navigateSection}
                  onOpenBooking={(sid) => book(sid)}
                  onOpenAddStudent={() => account("Student")}
                  onOpenCollectPayment={(sid) => postTransaction("Payment", sid)}
                  onOpenReportBreakdown={() => outage(vehicles[0]?.id)}
                  onOpenStudentProfile={openStudentProfile}
                  onOpenLesson={openBooking}
                  onAssessLesson={assess}
                />
              )}
            </>
          );
        }
        return (
          <DashboardHome
            d={d}
            selectedStudent={selectedStudent}
            chooser={chooser}
            onNavigate={navigateSection}
            onOpenBooking={(sid) => book(sid)}
            onOpenAddStudent={() => account("Student")}
            onOpenCollectPayment={(sid) => postTransaction("Payment", sid)}
            onOpenReportBreakdown={() =>
              form(
                "Select vehicle",
                async (p) => p,
                [["vehicle", options(vehicles)]],
                {},
                (p) => outage(p.vehicle),
              )
            }
            onOpenStudentProfile={openStudentProfile}
            onOpenLesson={openBooking}
            onAssessLesson={assess}
          />
        );
      }

      case "Students": {
        const tab = getTab("Students", "directory");
        const tabs = [
          ["directory", "Student Directory"],
          ["enquiries", "Enquiries & Trials"],
          ...(owner ? [["courses", "Courses"]] : []),
        ];
        return (
          <>
            <TabBar mod="Students" activeTab={tab} tabs={tabs} />
            {tab === "enquiries"
              ? renderSectionByKey("Enquiries")
              : tab === "courses" && owner
                ? renderSectionByKey("Courses")
                : renderSectionByKey("Learners")}
          </>
        );
      }

      case "Scheduling": {
        const tab = getTab("Scheduling", "calendar");
        const tabs = [
          ["calendar", "Calendar & Lessons"],
          ["availability", "Available Slots & Resources"],
          ...(me.role === "Office"
            ? [
                ["fleet", "Fleet"],
                ["staff", "Instructors"],
              ]
            : []),
        ];
        return (
          <>
            <TabBar mod="Scheduling" activeTab={tab} tabs={tabs} />
            {tab === "availability"
              ? renderSectionByKey("Available Vehicles & Instructors")
              : tab === "fleet"
                ? renderSectionByKey("Fleet")
                : tab === "staff"
                  ? renderSectionByKey("Team")
                  : renderSectionByKey("Schedule")}
          </>
        );
      }

      case "Book Lesson": {
        const tab = getTab("Book Lesson", "calendar");
        return (
          <>
            <TabBar
              mod="Book Lesson"
              activeTab={tab}
              tabs={[
                ["calendar", "Book & Schedule"],
                ["availability", "Available Instructors & Vehicles"],
              ]}
            />
            {tab === "availability"
              ? renderSectionByKey("Available Vehicles & Instructors")
              : renderSectionByKey("Schedule")}
          </>
        );
      }

      case "Schedule":
        return renderSectionByKey("Schedule");

      case "Training & Licence": {
        const tab = getTab("Training & Licence", "progress");
        return (
          <>
            <TabBar
              mod="Training & Licence"
              activeTab={tab}
              tabs={[
                ["progress", "Student Progress"],
                ["practice", "Practice Tests"],
                ["licences", "RTO & Licences"],
              ]}
            />
            {tab === "practice"
              ? renderSectionByKey("Practice")
              : tab === "licences"
                ? renderSectionByKey("Licences")
                : renderSectionByKey("Progress")}
          </>
        );
      }

      case "Licences": {
        const tab = getTab("Licences", "licences");
        return (
          <>
            <TabBar
              mod="Licences"
              activeTab={tab}
              tabs={[
                ["licences", "RTO & Licences"],
                ["progress", "Student Progress"],
              ]}
            />
            {tab === "progress"
              ? renderSectionByKey("Progress")
              : renderSectionByKey("Licences")}
          </>
        );
      }

      case "Licence":
        return renderSectionByKey("Licences");

      case "Student Progress":
        return renderSectionByKey("Progress");

      case "My Progress":
      case "Progress": {
        const tab = getTab(activeModule, "progress");
        const tabs = [
          ["progress", "Skill Progress"],
          ["practice", "Practice Tests"],
          ...(me.role === "Parent" ? [["licences", "Licence Status"]] : []),
        ];
        return (
          <>
            <TabBar mod={activeModule} activeTab={tab} tabs={tabs} />
            {tab === "practice"
              ? renderSectionByKey("Practice")
              : tab === "licences"
                ? renderSectionByKey("Licences")
                : renderSectionByKey("Progress")}
          </>
        );
      }

      case "Fleet & Staff": {
        const tab = getTab("Fleet & Staff", "vehicles");
        return (
          <>
            <TabBar
              mod="Fleet & Staff"
              activeTab={tab}
              tabs={[
                ["vehicles", "Vehicles, Maintenance & Fines"],
                ["staff", "Instructors & Shifts"],
              ]}
            />
            {tab === "staff"
              ? renderSectionByKey("Team")
              : renderSectionByKey("Fleet")}
          </>
        );
      }

      case "Report Issue":
        return (
          <>
            <div className="row mb-4">
              <Btn onClick={() => outage(me.id, "absence")}>
                Report Instructor Leave
              </Btn>
            </div>
            {renderSectionByKey("Fleet")}
          </>
        );

      case "Finance & Reports": {
        const tab = getTab("Finance & Reports", "payments");
        return (
          <>
            <TabBar
              mod="Finance & Reports"
              activeTab={tab}
              tabs={[
                ["payments", "Payments & Invoices"],
                ["payroll", "Instructor Payroll"],
                ["reports", "Revenue & Business Reports"],
              ]}
            />
            {tab === "payroll"
              ? renderSectionByKey("Payroll")
              : tab === "reports"
                ? renderSectionByKey("Analytics")
                : renderSectionByKey("Finance")}
          </>
        );
      }

      case "Payments":
        return renderSectionByKey("Finance");

      case "Settings":
      case "History":
      case "Inbox":
      case "Demo Center":
      case "AI Assistant":
        return renderSectionByKey(activeModule);

      default:
        return renderSectionByKey(page);
    }
  }

  const isHomeModule = ["Dashboard", "Home", "Today's Lessons"].includes(
    activeModule,
  );

  return (
    <>
      <div className="between title">
        <div>
          <small>{me.role} workspace · IST</small>
          <h1>
            {isHomeModule ? `Hello, ${me.name.split(" ")[0]}` : activeModule}
          </h1>
        </div>
        {student &&
          !pack(selectedStudent) &&
          ["Home", "Licence"].includes(activeModule) && (
            <Button onClick={() => navigateSection("Courses")}>
              Explore courses
            </Button>
          )}
        {isHomeModule && ((student && pack(selectedStudent)) || staff) && (
          <Button onClick={() => book()}>
            <Plus />
            Schedule lesson
          </Button>
        )}
      </div>
      {renderModuleContent()}
    </>
  );
}
