import type { DomainModule } from "@/types/domain";

export const assignmentsModule: DomainModule = {
  key: "assignments",
  name: "Assignments",
  summary:
    "Homework, project submissions, rubrics and timely teacher feedback.",
  status: "planned",
  capabilities: [
    "Assignment creation with due dates and attachments",
    "Student submissions and version history",
    "Rubrics and annotated feedback",
    "Deadline and workload visibility",
  ],
};
