import type { DomainModule } from "@/types/domain";

export const analyticsModule: DomainModule = {
  key: "analytics",
  name: "Analytics",
  summary:
    "Attendance, achievement and engagement signals that help staff act early.",
  status: "planned",
  capabilities: [
    "Attendance and achievement trends",
    "Cohort and subject comparisons",
    "Early-warning indicators with explainable rules",
    "Role-scoped reporting and exports",
  ],
};
