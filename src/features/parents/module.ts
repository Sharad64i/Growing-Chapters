import type { DomainModule } from "@/types/domain";

export const parentsModule: DomainModule = {
  key: "parents",
  name: "Parents & Guardians",
  summary:
    "Family access to attendance, progress, feedback and school communication.",
  status: "foundation",
  capabilities: [
    "Guardian records linked to one or more students",
    "Parent dashboard foundation",
    "Progress and attendance summaries planned",
    "Two-way messaging and meeting booking planned",
  ],
};
