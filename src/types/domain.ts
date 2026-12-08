export const ROLE_KEYS = [
  "platform_admin",
  "school_admin",
  "principal",
  "teacher",
  "student",
  "parent",
  "counsellor",
  "accountant",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

/** The four role experiences included in the Day 1 preview. */
export const DASHBOARD_ROLES = [
  "administrator",
  "teacher",
  "student",
  "parent",
] as const;

export type DashboardRole = (typeof DASHBOARD_ROLES)[number];

export const MODULE_KEYS = [
  "authentication",
  "school",
  "students",
  "teachers",
  "parents",
  "academics",
  "examinations",
  "assignments",
  "analytics",
  "learning",
  "career",
  "workspace",
  "wellbeing",
  "safety",
  "notifications",
  "messages",
  "announcements",
  "profile",
  "children",
  "administration",
] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];

/**
 * Module keys exposed under `/dashboard/<role>/<module>`. Authentication is an
 * application capability, not a dashboard module.
 */
export const DASHBOARD_MODULE_KEYS = MODULE_KEYS.filter(
  (key) => key !== "authentication",
) as readonly ModuleKey[];

export type ModuleStatus = "foundation" | "planned" | "in_progress";

export type DomainModule = {
  key: ModuleKey;
  name: string;
  summary: string;
  status: ModuleStatus;
  capabilities: readonly string[];
};

export type NavItem = {
  label: string;
  href: string;
  icon: import("lucide-react").LucideIcon;
  badge?: string;
};

export type NavGroup = {
  label: string;
  items: readonly NavItem[];
};

export type SchoolSummary = {
  id: string;
  name: string;
  shortName: string | null;
  academicYear: string | null;
  timezone: string;
  locale: string;
};

export type CurrentUser = {
  id: string;
  fullName: string;
  email: string;
  role: RoleKey;
  avatarUrl: string | null;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
