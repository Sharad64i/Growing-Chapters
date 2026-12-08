import type { DashboardRole } from "@/types/domain";

export type ShellIdentity = {
  name: string;
  email: string;
  avatarUrl: string | null;
  /**
   * True when the shell is showing the built-in sample persona rather than a
   * real Supabase session. Preview screens are always labelled.
   */
  isPreview: boolean;
};

export type AppShellProps = {
  children: React.ReactNode;
  previewMode: boolean;
  identity: ShellIdentity;
  availableRoles: readonly DashboardRole[];
  schoolName: string;
  contextLabel: string;
};
