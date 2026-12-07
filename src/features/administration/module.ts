import type { DomainModule } from "@/types/domain";

export const administrationModule: DomainModule = {
  key: "administration",
  name: "Administration",
  summary:
    "People, roles, permissions, school settings and audited operations.",
  status: "foundation",
  capabilities: [
    "Role catalogue and scoped user-role assignments",
    "Tenant-aware RLS policies",
    "School and academic-year settings planned",
    "Audit log and data-export workflows planned",
  ],
};
