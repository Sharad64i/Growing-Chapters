import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  Compass,
  FileText,
  Folder,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  MessageSquare,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";

import type { DashboardRole, NavGroup } from "@/types/domain";

export type RoleConfig = {
  key: DashboardRole;
  label: string;
  shortLabel: string;
  description: string;
  homeHref: string;
  previewUser: {
    name: string;
    title: string;
    initials: string;
  };
  navigation: readonly NavGroup[];
};

export const roleConfigs: Record<DashboardRole, RoleConfig> = {
  administrator: {
    key: "administrator",
    label: "School Administrator",
    shortLabel: "Administrator",
    description: "Whole-school operations, people and academic oversight.",
    homeHref: "/dashboard/administrator",
    previewUser: {
      name: "Amara Okafor",
      title: "School Administrator",
      initials: "AO",
    },
    navigation: [
      {
        label: "Overview",
        items: [
          {
            label: "Dashboard",
            href: "/dashboard/administrator",
            icon: LayoutDashboard,
          },
          { label: "Analytics", href: "/analytics", icon: BarChart3 },
          {
            label: "Notifications",
            href: "/notifications",
            icon: Bell,
            badge: "4",
          },
          { label: "My profile", href: "/profile", icon: Users },
        ],
      },
      {
        label: "School",
        items: [
          { label: "School & campuses", href: "/school", icon: Building2 },
          { label: "Students", href: "/students", icon: Users },
          { label: "Teachers", href: "/teachers", icon: GraduationCap },
          { label: "Parents & guardians", href: "/parents", icon: HeartHandshake },
          { label: "Academics", href: "/academics", icon: BookOpen },
          { label: "Attendance", href: "/attendance", icon: CalendarCheck },
          { label: "Timetable", href: "/timetable", icon: CalendarDays },
          { label: "Study material", href: "/study-materials", icon: FileText },
          { label: "Homework", href: "/homework", icon: ClipboardList },
          { label: "Evaluations", href: "/evaluations", icon: MessageSquare },
        ],
      },
      {
        label: "Programmes",
        items: [
          { label: "Examinations", href: "/examinations", icon: Award },
          { label: "Assignments", href: "/assignments", icon: ClipboardList },
          { label: "Learning", href: "/learning", icon: Compass },
          { label: "Career guidance", href: "/career", icon: Compass },
        ],
      },
      {
        label: "Student support",
        items: [
          { label: "Wellbeing", href: "/wellbeing", icon: HeartHandshake },
          { label: "Safety", href: "/safety", icon: ShieldCheck },
          { label: "Workspace", href: "/workspace", icon: Folder },
        ],
      },
      {
        label: "Operations",
        items: [
          { label: "Administration", href: "/administration", icon: Settings2 },
        ],
      },
    ],
  },
  teacher: {
    key: "teacher",
    label: "Teacher",
    shortLabel: "Teacher",
    description: "Classes, assignments, assessment and student support.",
    homeHref: "/dashboard/teacher",
    previewUser: {
      name: "Daniel Mensah",
      title: "Mathematics Teacher",
      initials: "DM",
    },
    navigation: [
      {
        label: "Overview",
        items: [
          { label: "Dashboard", href: "/dashboard/teacher", icon: LayoutDashboard },
          { label: "Notifications", href: "/notifications", icon: Bell, badge: "3" },
          { label: "My profile", href: "/profile", icon: Users },
        ],
      },
      {
        label: "Teaching",
        items: [
          { label: "My students", href: "/students", icon: Users },
          { label: "Attendance", href: "/attendance", icon: CalendarCheck },
          { label: "Timetable", href: "/timetable", icon: CalendarDays },
          { label: "Study material", href: "/study-materials", icon: FileText },
          { label: "Homework", href: "/homework", icon: ClipboardList },
          { label: "Evaluations", href: "/evaluations", icon: MessageSquare },
          { label: "Academics", href: "/academics", icon: BookOpen },
          { label: "Assignments", href: "/assignments", icon: ClipboardList },
          { label: "Examinations", href: "/examinations", icon: Award },
          { label: "Analytics", href: "/analytics", icon: BarChart3 },
        ],
      },
      {
        label: "Student support",
        items: [
          { label: "Wellbeing", href: "/wellbeing", icon: HeartHandshake },
          { label: "Learning", href: "/learning", icon: Compass },
          { label: "Career guidance", href: "/career", icon: Compass },
          { label: "Workspace", href: "/workspace", icon: Folder },
        ],
      },
      {
        label: "School",
        items: [{ label: "School & campuses", href: "/school", icon: Building2 }],
      },
    ],
  },
  student: {
    key: "student",
    label: "Student",
    shortLabel: "Student",
    description: "Learning, assessments, goals and personal progress.",
    homeHref: "/dashboard/student",
    previewUser: {
      name: "Maya Sharma",
      title: "Class 8 · Section B",
      initials: "MS",
    },
    navigation: [
      {
        label: "Overview",
        items: [
          { label: "Dashboard", href: "/dashboard/student", icon: LayoutDashboard },
          { label: "Notifications", href: "/notifications", icon: Bell, badge: "2" },
          { label: "My profile", href: "/profile", icon: Users },
        ],
      },
      {
        label: "My learning",
        items: [
          { label: "Academics", href: "/academics", icon: BookOpen },
          { label: "Attendance", href: "/attendance", icon: CalendarCheck },
          { label: "Timetable", href: "/timetable", icon: CalendarDays },
          { label: "Study material", href: "/study-materials", icon: FileText },
          { label: "Homework", href: "/homework", icon: ClipboardList },
          { label: "Evaluations", href: "/evaluations", icon: MessageSquare },
          { label: "Examinations", href: "/examinations", icon: Award },
          { label: "Learning roadmap", href: "/learning", icon: Compass },
        ],
      },
      {
        label: "My future",
        items: [
          { label: "Career guidance", href: "/career", icon: Compass },
          { label: "Workspace", href: "/workspace", icon: Folder },
        ],
      },
      {
        label: "My wellbeing",
        items: [
          { label: "Wellbeing", href: "/wellbeing", icon: HeartHandshake },
          { label: "Safety", href: "/safety", icon: ShieldCheck },
        ],
      },
    ],
  },
  parent: {
    key: "parent",
    label: "Parent",
    shortLabel: "Parent",
    description: "Your child's progress, attendance, feedback and school life.",
    homeHref: "/dashboard/parent",
    previewUser: {
      name: "Priya Sharma",
      title: "Parent of Maya Sharma",
      initials: "PS",
    },
    navigation: [
      {
        label: "Overview",
        items: [
          { label: "Dashboard", href: "/dashboard/parent", icon: LayoutDashboard },
          { label: "Notifications", href: "/notifications", icon: Bell, badge: "1" },
          { label: "Messages", href: "/messages", icon: MessageSquare },
        ],
      },
      {
        label: "Progress",
        items: [
          { label: "Progress report", href: "/analytics", icon: BarChart3 },
          { label: "Examinations", href: "/examinations", icon: Award },
          { label: "Homework", href: "/homework", icon: ClipboardList },
          { label: "Evaluations", href: "/evaluations", icon: MessageSquare },
          { label: "Calendar", href: "/academics", icon: CalendarDays },
          { label: "Attendance", href: "/attendance", icon: CalendarCheck },
          { label: "Timetable", href: "/timetable", icon: CalendarDays },
          { label: "Study material", href: "/study-materials", icon: FileText },
        ],
      },
      {
        label: "Wellbeing",
        items: [
          { label: "Wellbeing", href: "/wellbeing", icon: HeartHandshake },
          { label: "Safety", href: "/safety", icon: ShieldCheck },
        ],
      },
      {
        label: "School",
        items: [
          { label: "Announcements", href: "/announcements", icon: Bell },
          { label: "School & campuses", href: "/school", icon: Building2 },
          { label: "Career guidance", href: "/career", icon: Compass },
          { label: "My profile", href: "/profile", icon: Users },
        ],
      },
    ],
  },
};

export const dashboardRoles = Object.keys(roleConfigs) as DashboardRole[];

export function isDashboardRole(value: string): value is DashboardRole {
  return value in roleConfigs;
}

export function getRoleConfig(role: DashboardRole): RoleConfig {
  return roleConfigs[role];
}

/**
 * Module URLs are role-scoped so the active workspace is always explicit in
 * the URL. Dashboard home links are already absolute.
 */
export function getNavHref(role: DashboardRole, href: string): string {
  if (href.startsWith("/dashboard")) {
    return href;
  }

  return `/dashboard/${role}${href}`;
}

export const roleLabels: Record<DashboardRole, string> = {
  administrator: "Administrator",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent",
};

export const moduleIcons = {
  overview: LayoutDashboard,
  school: Building2,
  students: Users,
  teachers: GraduationCap,
  parents: HeartHandshake,
  academics: BookOpen,
  examinations: Award,
  assignments: ClipboardList,
  evaluations: MessageSquare,
  analytics: BarChart3,
  learning: Compass,
  career: Compass,
  workspace: Folder,
  wellbeing: HeartHandshake,
  safety: ShieldCheck,
  notifications: Bell,
  administration: Settings2,
  file: FileText,
} as const;
