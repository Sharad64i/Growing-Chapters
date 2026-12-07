import type { DomainModule } from "@/types/domain";

export const authenticationModule: DomainModule = {
  key: "authentication",
  name: "Authentication",
  summary:
    "Identity, sessions and account access for every member of the school community.",
  status: "foundation",
  capabilities: [
    "Supabase email/password sign-in with validated forms",
    "Request-scoped session refresh through Next.js Proxy",
    "Role-aware routing foundation",
    "Invitations, password recovery and MFA planned",
  ],
};
