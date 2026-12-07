import type { DomainModule } from "@/types/domain";

export const workspaceModule: DomainModule = {
  key: "workspace",
  name: "Student Workspace",
  summary:
    "A safe place for documents, notes, portfolios and learning evidence.",
  status: "planned",
  capabilities: [
    "Private document storage with signed access",
    "Notes and project folders",
    "Student portfolio and achievements",
    "Provider-agnostic storage abstraction",
  ],
};
