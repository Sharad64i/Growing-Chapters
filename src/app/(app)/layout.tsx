import { AppShell } from "@/components/layout/app-shell";
import { requireAuth, isPreviewContext } from "@/lib/auth/guards";
import { dashboardRoles as allDashboardRoles } from "@/config/navigation";
import { isDemoMode } from "@/lib/env";

/**
 * The application shell reads the real session, so it is request-bound rather
 * than part of the prerendered static shell. This is the documented Cache
 * Components escape hatch for a blocking authenticated shell.
 */
export const instant = false;

export default async function ApplicationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await requireAuth();
  const isPreviewUser = isPreviewContext(context);

  const identity = {
    name:
      context.profile?.fullName ??
      context.user.email ??
      "Signed-in user",
    email: context.user.email,
    avatarUrl: context.profile?.avatarUrl ?? null,
    isPreview: isPreviewUser,
  };

  const availableRoles = isPreviewUser
    ? allDashboardRoles
    : context.dashboardRoles;

  const contextLabel = context.school
    ? [context.school.academicYear, context.school.name]
        .filter(Boolean)
        .join(" · ")
    : "No school membership";

  return (
    <AppShell
      previewMode={isPreviewUser && isDemoMode}
      identity={identity}
      availableRoles={availableRoles}
      schoolName={context.school?.name ?? "Next Chapter"}
      contextLabel={contextLabel}
    >
      {children}
    </AppShell>
  );
}
