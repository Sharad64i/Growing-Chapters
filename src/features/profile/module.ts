import type { DomainModule } from "@/types/domain";

export const profileModule: DomainModule = {
  key: "profile",
  name: "Profile",
  summary: "Personal account and role profile details.",
  status: "in_progress",
  capabilities: [
    "Guardian contact details",
    "Role-scoped profile management",
    "Account-linked identity",
    "School-scoped profile data",
  ],
};
