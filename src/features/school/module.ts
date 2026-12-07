import type { DomainModule } from "@/types/domain";

export const schoolModule: DomainModule = {
  key: "school",
  name: "School",
  summary:
    "Tenant-level structure: schools, campuses, academic years, classes and sections.",
  status: "foundation",
  capabilities: [
    "School and campus records with tenant isolation",
    "Academic year lifecycle and current-year selection",
    "Class and section structure from Class 1 to Class 12",
    "Subject catalogue per school",
  ],
};
