import {
  Award,
  BookOpen,
  Building2,
  CalendarCheck,
  Compass,
  FileText,
  GraduationCap,
  HeartHandshake,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type MarketingStatus = "live" | "progress" | "planned";

export const statusLabels: Record<MarketingStatus, string> = {
  live: "Live",
  progress: "In progress",
  planned: "Planned",
};

export const navLinks = [
  { label: "Platform", href: "#platform" },
  { label: "Who we are", href: "#who-we-are" },
  { label: "Portals", href: "#portals" },
  { label: "Security", href: "#security" },
  { label: "FAQ", href: "#faq" },
] as const;

export const heroFacts = [
  { label: "Built for", value: "Classes 1 to 12" },
  { label: "Portals", value: "Four roles, one record" },
  { label: "Tenancy", value: "Isolated by school" },
] as const;

export type Principle = {
  icon: LucideIcon;
  title: string;
  detail: string;
};

export const principles: readonly Principle[] = [
  {
    icon: Users,
    title: "Identity before insight",
    detail:
      "Every screen starts from a verified person and role. If the relationship is not real, the data is not visible.",
  },
  {
    icon: Award,
    title: "Evidence over guesswork",
    detail:
      "Marks, attendance and feedback stay traceable. AI can draft, but a teacher approves what a student sees.",
  },
  {
    icon: HeartHandshake,
    title: "Support sits beside academics",
    detail:
      "Wellbeing, safety and career guidance belong in the same record as marks, not in a separate system.",
  },
  {
    icon: FileText,
    title: "Honest about the build",
    detail:
      "Live, in progress and planned are labelled on this page. No preview is dressed up as a finished product.",
  },
];

export type PillarItem = {
  name: string;
  detail: string;
  status: MarketingStatus;
};

export type Pillar = {
  icon: LucideIcon;
  title: string;
  kicker: string;
  summary: string;
  items: readonly PillarItem[];
};

export const pillars: readonly Pillar[] = [
  {
    icon: BookOpen,
    title: "Academic operations",
    kicker: "The school day",
    summary:
      "The daily operating record: who is enrolled, who is present, what was taught and what is due.",
    items: [
      {
        name: "Academics and structure",
        detail: "Years, terms, campuses, classes, sections and subjects.",
        status: "live",
      },
      {
        name: "Attendance",
        detail: "Marked by class or section and visible only to the right roles.",
        status: "live",
      },
      {
        name: "Timetable",
        detail: "Weekly schedules with time-overlap and room double-booking checks.",
        status: "live",
      },
      {
        name: "Study material",
        detail: "Published resources with private, signed downloads.",
        status: "live",
      },
      {
        name: "Homework",
        detail: "Assigned, submitted and reviewed, then locked once reviewed.",
        status: "live",
      },
    ],
  },
  {
    icon: Award,
    title: "Assessment and feedback",
    kicker: "From script to result",
    summary:
      "From exam setup to a published result, with a person approving every step that reaches a student.",
    items: [
      {
        name: "Examinations",
        detail: "Exam plans and paper timetables with duplicate-subject and room checks.",
        status: "live",
      },
      {
        name: "Marks entry",
        detail: "Bulk entry with absent flags, percentages, grades and pass or fail.",
        status: "live",
      },
      {
        name: "Evaluation review",
        detail: "Question-level marking, model answers, audit trail and recheck requests.",
        status: "live",
      },
      {
        name: "Teacher feedback",
        detail: "Evaluations shared with the student or kept staff-only.",
        status: "live",
      },
      {
        name: "Assignments",
        detail: "A separate workflow for longer coursework and project work.",
        status: "progress",
      },
    ],
  },
  {
    icon: HeartHandshake,
    title: "Student support",
    kicker: "The whole child",
    summary:
      "The parts of school that decide how a student experiences it, kept next to the academic record.",
    items: [
      {
        name: "Announcements",
        detail: "School notices aimed at the right audience.",
        status: "progress",
      },
      {
        name: "Messages",
        detail: "Direct school-to-family communication in one thread.",
        status: "progress",
      },
      {
        name: "Notifications",
        detail: "A single feed across modules, instead of scattered updates.",
        status: "progress",
      },
      {
        name: "Wellbeing",
        detail: "Confidential pastoral notes for the staff who need them.",
        status: "planned",
      },
      {
        name: "Safety",
        detail: "Incident tracking and safeguarding follow-up.",
        status: "planned",
      },
    ],
  },
  {
    icon: Compass,
    title: "Future readiness",
    kicker: "What comes next",
    summary:
      "What a student is working towards, not only what they scored in the last exam.",
    items: [
      {
        name: "Learning roadmap",
        detail: "A visible path from current mastery to the next goal.",
        status: "planned",
      },
      {
        name: "Career guidance",
        detail: "Options and guidance from Class 1 through Class 12.",
        status: "planned",
      },
      {
        name: "Progress analytics",
        detail: "Trends across attendance, work and results over time.",
        status: "progress",
      },
      {
        name: "Student workspace",
        detail: "A private space for a student's own files and notes.",
        status: "planned",
      },
    ],
  },
];

export type Portal = {
  icon: LucideIcon;
  role: string;
  description: string;
  points: readonly string[];
};

export const portals: readonly Portal[] = [
  {
    icon: Building2,
    role: "School administrator",
    description: "Whole-school operations, people and academic oversight.",
    points: [
      "Students, teachers and guardians from admission to account closure.",
      "Academic structure, attendance and timetable across every campus.",
      "Invitations, role access and account lifecycle, with no public sign-up.",
      "Results and evaluation review, gated before anything is published.",
    ],
  },
  {
    icon: GraduationCap,
    role: "Teacher",
    description: "Assigned classes, assessment and follow-up.",
    points: [
      "Only the classes, sections and subjects a teacher is assigned to.",
      "Attendance, study material, homework and its review.",
      "Marks entry with absent flags, grades and pass or fail.",
      "Question-level marking, model answers and a recheck inbox.",
    ],
  },
  {
    icon: BookOpen,
    role: "Student",
    description: "Learning, assessment and personal progress.",
    points: [
      "Timetable, study material and homework in one place.",
      "Published results with per-question feedback and answer scripts.",
      "Shared evaluations, and a recheck request when something looks wrong.",
      "A learning roadmap that shows what comes next.",
    ],
  },
  {
    icon: HeartHandshake,
    role: "Parent or guardian",
    description: "A clear view of their own child.",
    points: [
      "Only children who have been verified and linked by the school.",
      "Attendance, published results and feedback shared with families.",
      "Announcements and messages from the school.",
      "No access to staff-only notes or other families' records.",
    ],
  },
];

export type Step = {
  icon: LucideIcon;
  title: string;
  detail: string;
};

export const steps: readonly Step[] = [
  {
    icon: Building2,
    title: "Set up the school",
    detail:
      "Profile, campuses, academic year, classes, sections and subjects. One tenant, many campuses.",
  },
  {
    icon: Users,
    title: "Invite your people",
    detail:
      "Accounts are issued by the school and linked to a role. There is no open registration screen.",
  },
  {
    icon: CalendarCheck,
    title: "Run the term",
    detail:
      "Attendance, timetable, material, homework and exams, with review gates on results.",
  },
  {
    icon: Compass,
    title: "Follow the journey",
    detail:
      "One student record, four role-scoped views, shared only with the people who should see it.",
  },
];

export type TrustPoint = {
  title: string;
  detail: string;
};

export const trustPoints: readonly TrustPoint[] = [
  {
    title: "Tenant-isolated by design",
    detail:
      "Every query is scoped to the school. Cross-school reads are rejected on the server, not hidden in the interface.",
  },
  {
    title: "Row-level security",
    detail:
      "Postgres policies sit beneath the application layer, so the database itself enforces who can read or write each row.",
  },
  {
    title: "Server-side permissions",
    detail:
      "Guards run before a page streams or an action executes. A disabled role loses access immediately.",
  },
  {
    title: "No public registration",
    detail:
      "Administrators, teachers, students and guardians are invited and linked by the school.",
  },
  {
    title: "Verified guardians only",
    detail:
      "Parents see linked children. An unverified link returns nothing, in the UI and in the API.",
  },
  {
    title: "Private documents",
    detail:
      "Files are served through signed, server-checked routes rather than public storage buckets.",
  },
];

export const statusBoard = [
  {
    label: "Live today",
    status: "live" as const,
    detail: "Implemented and verified against a local Supabase stack.",
    items: [
      "School and academic setup",
      "Students, teachers, guardians",
      "Attendance",
      "Timetable",
      "Study material",
      "Homework",
      "Examinations and marks",
      "Evaluation review",
      "Four role portals",
      "Account lifecycle",
    ],
  },
  {
    label: "In progress",
    status: "progress" as const,
    detail: "Present in the preview; depth and workflows are still being finished.",
    items: [
      "Progress analytics",
      "Announcements",
      "Messages",
      "Notifications",
      "Assignments",
    ],
  },
  {
    label: "Planned",
    status: "planned" as const,
    detail: "Designed and scheduled, not yet available to schools.",
    items: [
      "Wellbeing",
      "Safety",
      "Learning roadmap",
      "Career guidance",
      "Student workspace",
    ],
  },
] as const;

export type FaqItem = {
  question: string;
  answer: string;
};

export const faqs: readonly FaqItem[] = [
  {
    question: "Which schools and classes is Next Chapter for?",
    answer:
      "Schools serving Classes 1 to 12, including schools with more than one campus. Academic years, terms, classes, sections and subjects are configured per school, so each campus keeps its own structure inside one tenant.",
  },
  {
    question: "Do we have to replace our existing systems on day one?",
    answer:
      "No. The platform is organised into modules. A school can start with people and academic structure, then add attendance, timetable, homework and examinations as it is ready. Nothing forces a full migration in the first term.",
  },
  {
    question: "How do you stop one school from seeing another?",
    answer:
      "Every read and write is scoped to the signed-in user's school. That scope is enforced in server code and again in Postgres row-level security, so a cross-tenant request fails closed even if the UI is bypassed.",
  },
  {
    question: "What can parents see?",
    answer:
      "Only children verified and linked by the school. They see attendance, published results, feedback shared with families, announcements and messages. Confidential staff notes and other families' records are never exposed.",
  },
  {
    question: "Does AI mark the papers?",
    answer:
      "No. AI can draft a model answer or feedback when a teacher asks for it, and low-confidence or unreadable cases are flagged for manual review. Final marks, approval and publishing stay with the teacher.",
  },
  {
    question: "How is a result kept from being published by mistake?",
    answer:
      "Evaluation review runs server-side checks before publishing: missing marks, unapproved model answers, invalid choice rules, marks above the maximum, unmapped pages and similar feedback with different marks. Serious unresolved issues block publication unless a teacher dismisses them with a written reason.",
  },
  {
    question: "How does a school get access?",
    answer:
      "Access is provisioned by the school. Sign in with the school email that was invited, or open the preview to walk through the workspace with sample data before a real account exists.",
  },
];
