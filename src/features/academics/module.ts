import type { DomainModule } from "@/types/domain";

export const academicsModule: DomainModule = {
  key: "academics",
  name: "Academics",
  summary:
    "Curriculum, timetable, subject allocation and day-to-day academic operations.",
  status: "planned",
  capabilities: [
    "Timetable builder with conflict detection",
    "Subject and section allocation",
    "Lesson plans and curriculum coverage",
    "Academic calendar and term structure",
  ],
};
