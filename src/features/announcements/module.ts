import type { DomainModule } from "@/types/domain";

export const announcementsModule: DomainModule = {
  key: "announcements",
  name: "Announcements",
  summary: "School announcements shared with the right audience.",
  status: "in_progress",
  capabilities: [
    "School-wide and audience-targeted announcements",
    "Parent-visible updates",
    "Chronological announcement feed",
    "School-scoped publishing",
  ],
};
