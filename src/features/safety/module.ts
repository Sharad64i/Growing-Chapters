import type { DomainModule } from "@/types/domain";

export const safetyModule: DomainModule = {
  key: "safety",
  name: "Safety & Safeguarding",
  summary:
    "Restricted safeguarding workflows, emergency information and audit trails.",
  status: "planned",
  capabilities: [
    "Confidential safeguarding reports",
    "Restricted access and audited actions",
    "Emergency contact and medical information",
    "Incident follow-up and resolution tracking",
  ],
};
