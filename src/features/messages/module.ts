import type { DomainModule } from "@/types/domain";

export const messagesModule: DomainModule = {
  key: "messages",
  name: "Messages",
  summary: "Secure communication between families and the school.",
  status: "in_progress",
  capabilities: [
    "Parent-to-school messaging",
    "Guardian-linked student context",
    "Message history",
    "Role-scoped access",
  ],
};
