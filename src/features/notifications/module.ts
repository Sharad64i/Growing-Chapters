import type { DomainModule } from "@/types/domain";

export const notificationsModule: DomainModule = {
  key: "notifications",
  name: "Notifications",
  summary:
    "Timely, preference-aware communication across the school community.",
  status: "planned",
  capabilities: [
    "In-app notification centre",
    "Announcements by role, class or section",
    "Email and push delivery planned",
    "Per-user preferences and quiet hours",
  ],
};
