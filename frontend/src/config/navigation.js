import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CarFront,
  Receipt,
  GraduationCap,
  ShieldCheck,
  AlertTriangle,
  Home,
  CalendarPlus,
  TrendingUp,
  CreditCard,
  Settings,
  Bell,
  History,
  FlaskConical,
  Bot,
} from "lucide-react";

export const SECTION_ICONS = {
  // Owner & Office
  Dashboard: LayoutDashboard,
  Students: Users,
  Scheduling: CalendarDays,
  "Training & Licence": GraduationCap,
  "Fleet & Staff": CarFront,
  "Finance & Reports": Receipt,
  Licences: ShieldCheck,
  Payments: CreditCard,
  // Instructor
  "Today's Lessons": CalendarDays,
  Schedule: CalendarDays,
  "Student Progress": TrendingUp,
  "Report Issue": AlertTriangle,
  // Student & Parent
  Home,
  "Book Lesson": CalendarPlus,
  "My Progress": TrendingUp,
  Progress: TrendingUp,
  Licence: ShieldCheck,
  // Secondary / Legacy
  Settings,
  History,
  Inbox: Bell,
  "Demo Center": FlaskConical,
  "AI Assistant": Bot,
};

export const ROLE_NAV_PATHS = {
  Owner: [
    "Dashboard",
    "Students",
    "Scheduling",
    "Training & Licence",
    "Fleet & Staff",
    "Finance & Reports",
  ],
  Office: ["Dashboard", "Students", "Scheduling", "Licences", "Payments"],
  Instructor: ["Today's Lessons", "Schedule", "Student Progress", "Report Issue"],
  Student: ["Home", "Book Lesson", "My Progress", "Licence", "Payments"],
  Parent: ["Home", "Progress", "Schedule", "Payments"],
};

// Secondary routes accessible from header/profile/contextual actions (not in sidebar)
export const SECONDARY_SECTIONS = [
  "Settings",
  "History",
  "Inbox",
  "Demo Center",
  "AI Assistant",
];

// Backward-compatible mapping from legacy section names to { module, tab } per role
export function resolveSection(rawSection = "Dashboard", role = "Owner") {
  const section = decodeURIComponent(rawSection || "Dashboard");

  if (SECONDARY_SECTIONS.includes(section)) {
    return { module: section, tab: null };
  }

  const allowed = ROLE_NAV_PATHS[role] || ROLE_NAV_PATHS.Owner;
  if (allowed.includes(section)) {
    return { module: section, tab: null };
  }

  if (role === "Owner") {
    const map = {
      Overview: { module: "Dashboard", tab: null },
      Learners: { module: "Students", tab: "directory" },
      Enquiries: { module: "Students", tab: "enquiries" },
      Courses: { module: "Students", tab: "courses" },
      Schedule: { module: "Scheduling", tab: "calendar" },
      "Available Vehicles & Instructors": { module: "Scheduling", tab: "availability" },
      Progress: { module: "Training & Licence", tab: "progress" },
      Practice: { module: "Training & Licence", tab: "practice" },
      Licences: { module: "Training & Licence", tab: "licences" },
      Fleet: { module: "Fleet & Staff", tab: "vehicles" },
      Team: { module: "Fleet & Staff", tab: "staff" },
      Finance: { module: "Finance & Reports", tab: "payments" },
      Payroll: { module: "Finance & Reports", tab: "payroll" },
      Analytics: { module: "Finance & Reports", tab: "reports" },
    };
    return map[section] || { module: "Dashboard", tab: null };
  }

  if (role === "Office") {
    const map = {
      Overview: { module: "Dashboard", tab: null },
      Learners: { module: "Students", tab: "directory" },
      Enquiries: { module: "Students", tab: "enquiries" },
      Courses: { module: "Students", tab: "courses" },
      Schedule: { module: "Scheduling", tab: "calendar" },
      "Available Vehicles & Instructors": { module: "Scheduling", tab: "availability" },
      Fleet: { module: "Scheduling", tab: "fleet" },
      Team: { module: "Scheduling", tab: "staff" },
      Licences: { module: "Licences", tab: "licences" },
      Progress: { module: "Licences", tab: "progress" },
      Finance: { module: "Payments", tab: "payments" },
    };
    return map[section] || { module: "Dashboard", tab: null };
  }

  if (role === "Instructor") {
    const map = {
      Overview: { module: "Today's Lessons", tab: null },
      Dashboard: { module: "Today's Lessons", tab: null },
      Schedule: { module: "Schedule", tab: null },
      Progress: { module: "Student Progress", tab: null },
      Fleet: { module: "Report Issue", tab: null },
      Payroll: { module: "Today's Lessons", tab: "payroll" },
    };
    return map[section] || { module: "Today's Lessons", tab: null };
  }

  if (role === "Student") {
    const map = {
      Overview: { module: "Home", tab: null },
      Dashboard: { module: "Home", tab: null },
      Courses: { module: "Home", tab: "courses" },
      Schedule: { module: "Book Lesson", tab: null },
      "Available Vehicles & Instructors": { module: "Book Lesson", tab: "availability" },
      Progress: { module: "My Progress", tab: "progress" },
      Practice: { module: "My Progress", tab: "practice" },
      Licences: { module: "Licence", tab: null },
      Finance: { module: "Payments", tab: null },
    };
    return map[section] || { module: "Home", tab: null };
  }

  if (role === "Parent") {
    const map = {
      Overview: { module: "Home", tab: null },
      Dashboard: { module: "Home", tab: null },
      Progress: { module: "Progress", tab: "progress" },
      Practice: { module: "Progress", tab: "practice" },
      Licences: { module: "Progress", tab: "licences" },
      Schedule: { module: "Schedule", tab: null },
      Finance: { module: "Payments", tab: null },
    };
    return map[section] || { module: "Home", tab: null };
  }

  return { module: allowed[0] || "Dashboard", tab: null };
}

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
