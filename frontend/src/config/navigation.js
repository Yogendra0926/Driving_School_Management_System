import {
  LayoutDashboard,
  Users,
  MessagesSquare,
  CalendarDays,
  CarFront,
  Receipt,
  GraduationCap,
  Contact,
  ChartNoAxesCombined,
  BookOpen,
  Settings,
  Bell,
  ShieldCheck,
  Wallet,
  History,
  FlaskConical,
  Compass,
  Bot,
} from "lucide-react";

export const SECTION_ICONS = {
  Overview: LayoutDashboard,
  Courses: BookOpen,
  "Available Vehicles & Instructors": Compass,
  Enquiries: MessagesSquare,
  Learners: Users,
  Schedule: CalendarDays,
  Team: Contact,
  Fleet: CarFront,
  Progress: GraduationCap,
  Practice: BookOpen,
  Licences: ShieldCheck,
  Finance: Receipt,
  Payroll: Wallet,
  Analytics: ChartNoAxesCombined,
  "AI Assistant": Bot,
  Settings,
  History,
  "Demo Center": FlaskConical,
  Inbox: Bell,
};

export const ROLE_NAV_PATHS = {
  Owner: Object.keys(SECTION_ICONS).filter((k) => k !== "Courses"),
  Office: [
    "Overview",
    "Enquiries",
    "Learners",
    "Schedule",
    "Team",
    "Fleet",
    "Licences",
    "Finance",
    "History",
    "Inbox",
  ],
  Instructor: ["Overview", "Schedule", "Progress", "Fleet", "Payroll", "Inbox"],
  Student: [
    "Overview",
    "Courses",
    "Available Vehicles & Instructors",
    "Schedule",
    "Progress",
    "Practice",
    "Licences",
    "Finance",
    "AI Assistant",
    "Inbox",
  ],
  Parent: [
    "Overview",
    "Schedule",
    "Progress",
    "Practice",
    "Licences",
    "Finance",
    "Inbox",
  ],
};

export const RTO_STATUSES = [
  "Documents Pending",
  "Documents Submitted",
  "Verification Pending",
  "Documents Verified",
  "Learner Licence Applied",
  "Learner Test Scheduled",
  "Learner Test Passed",
  "Learner Licence Issued",
  "Waiting Period",
  "Eligible for Driving Test",
  "Driving Test Scheduled",
  "Driving Test Failed",
  "Reattempt Scheduled",
  "Driving Test Passed",
  "Licence Completed",
];

export const LIVE_LESSON_STATUSES = ["Scheduled", "Confirmed", "In Progress"];

export const PUBLIC_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/courses", label: "Courses" },
  { href: "/instructors", label: "Instructors" },
  { href: "/contact", label: "Contact" },
];

export const PROTECTED_ROUTE_PREFIXES = [
  "/app",
  "/admin",
  "/instructor",
  "/student",
];

export function getDashboardHomeForRole(role, search = "") {
  const hasCourse = search && new URLSearchParams(search).has("course");
  if (role === "Student" && hasCourse) {
    return `/app/Courses${search}`;
  }
  switch (role) {
    case "Owner":
    case "Office":
      return "/admin/dashboard";
    case "Instructor":
      return "/instructor/dashboard";
    case "Student":
    case "Parent":
      return "/student/dashboard";
    default:
      return "/app";
  }
}

export function getSectionHref(section) {
  return `/app/${encodeURIComponent(section)}`;
}
