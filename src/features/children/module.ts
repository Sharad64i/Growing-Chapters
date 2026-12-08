import type { DomainModule } from "@/types/domain";

export const childrenModule: DomainModule = {
  key: "children",
  name: "Children",
  summary: "Linked-student progress and records for guardians.",
  status: "in_progress",
  capabilities: [
    "Verified guardian-student access",
    "Attendance and assignment visibility",
    "Results and teacher feedback",
    "Child-specific progress view",
  ],
};
