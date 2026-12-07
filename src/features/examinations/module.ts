import type { DomainModule } from "@/types/domain";

export const examinationsModule: DomainModule = {
  key: "examinations",
  name: "Examinations",
  summary:
    "Assessment scheduling, marks entry, moderation and report cards.",
  status: "planned",
  capabilities: [
    "Exam schedules and assessment weightings",
    "Secure marks entry and moderation",
    "Report card generation",
    "Teacher narrative feedback",
  ],
};
