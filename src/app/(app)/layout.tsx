import { AppShell } from "@/components/layout/app-shell";
import { isDemoMode } from "@/lib/env";

/**
 * The application shell derives the active workspace from the URL. Until the
 * shell reads a real session on the server, that makes the route request-bound
 * rather than part of the prerendered static shell. This is the documented
 * Cache Components escape hatch for a blocking authenticated shell.
 */
export const instant = false;

export default function ApplicationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell previewMode={isDemoMode}>{children}</AppShell>;
}
