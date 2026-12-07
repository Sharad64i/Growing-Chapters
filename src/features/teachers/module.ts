import type { DomainModule } from "@/types/domain";

export const teachersModule: DomainModule = {
  key: "teachers",
  name: "Teachers",
  summary:
    "Staff records, teaching allocation and the teacher's daily workspace.",
  status: "foundation",
  capabilities: [
    "Teacher directory and employment records",
    "Subject and section allocation planned",
    "Classroom and grading workspace planned",
    "Workload and cover overview planned",
  ],
};
