import type { DomainModule } from "@/types/domain";

export const wellbeingModule: DomainModule = {
  key: "wellbeing",
  name: "Wellbeing",
  summary:
    "Pastoral check-ins, life skills and early support for every student.",
  status: "planned",
  capabilities: [
    "Student check-ins with privacy controls",
    "Pastoral notes and referral workflow",
    "Life-skills curriculum",
    "Wellbeing trend summaries for counsellors",
  ],
};
