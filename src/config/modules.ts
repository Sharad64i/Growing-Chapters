import { administrationModule } from "@/features/administration/module";
import { academicsModule } from "@/features/academics/module";
import { analyticsModule } from "@/features/analytics/module";
import { announcementsModule } from "@/features/announcements/module";
import { assignmentsModule } from "@/features/assignments/module";
import { authenticationModule } from "@/features/authentication/module";
import { careerModule } from "@/features/career/module";
import { childrenModule } from "@/features/children/module";
import { examinationsModule } from "@/features/examinations/module";
import { learningModule } from "@/features/learning/module";
import { messagesModule } from "@/features/messages/module";
import { notificationsModule } from "@/features/notifications/module";
import { parentsModule } from "@/features/parents/module";
import { profileModule } from "@/features/profile/module";
import { safetyModule } from "@/features/safety/module";
import { schoolModule } from "@/features/school/module";
import { studentsModule } from "@/features/students/module";
import { teachersModule } from "@/features/teachers/module";
import { wellbeingModule } from "@/features/wellbeing/module";
import { workspaceModule } from "@/features/workspace/module";
import type { DomainModule, ModuleKey } from "@/types/domain";

/**
 * The module registry is the single source of truth for domain metadata used
 * by placeholder pages and navigation. Feature code lives beside each module.
 */
export const domainModules: readonly DomainModule[] = [
  authenticationModule,
  schoolModule,
  studentsModule,
  teachersModule,
  parentsModule,
  academicsModule,
  examinationsModule,
  assignmentsModule,
  analyticsModule,
  learningModule,
  careerModule,
  workspaceModule,
  wellbeingModule,
  safetyModule,
  notificationsModule,
  messagesModule,
  announcementsModule,
  profileModule,
  childrenModule,
  administrationModule,
];

export const moduleByKey = new Map<ModuleKey, DomainModule>(
  domainModules.map((entry) => [entry.key, entry]),
);

/**
 * Authentication is an application capability rather than a dashboard module,
 * so it is excluded from the role-scoped module routes.
 */
export const dashboardModules = domainModules.filter(
  (entry) => entry.key !== "authentication",
);

export const dashboardModuleByKey = new Map<ModuleKey, DomainModule>(
  dashboardModules.map((entry) => [entry.key, entry]),
);

export function isDashboardModuleKey(value: string): value is ModuleKey {
  return dashboardModuleByKey.has(value as ModuleKey);
}

export function getModule(key: ModuleKey): DomainModule {
  const domainModule = moduleByKey.get(key);

  if (!domainModule) {
    throw new Error(`Unknown module: ${key}`);
  }

  return domainModule;
}

export const moduleStatusLabels = {
  foundation: "Foundation ready",
  in_progress: "In progress",
  planned: "Planned",
} as const;
