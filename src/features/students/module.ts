import type { DomainModule } from "@/types/domain";

export const studentsModule: DomainModule = {
  key: "students",
  name: "Students",
  summary:
    "A longitudinal student record spanning enrolment, academics and wellbeing.",
  status: "foundation",
  capabilities: [
    "Admission and enrolment records",
    "Class and section placement",
    "Guardian relationships and emergency contacts",
    "Student journey timeline planned",
  ],
};
