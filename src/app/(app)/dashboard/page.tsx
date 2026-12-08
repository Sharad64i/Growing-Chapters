import { redirect } from "next/navigation";

import { getAuthContext } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { ACCESS_PENDING_PATH } from "@/lib/auth/guards";

export const instant = false;

/**
 * Resolves the signed-in user's role and sends them to the matching workspace.
 * This is the single entry point after sign-in, so the redirect rule lives in
 * one place rather than being duplicated in forms and links.
 */
export default async function DashboardIndexPage() {
  const context = await getAuthContext();
  const role = context?.primaryRole ?? (isDemoMode ? "administrator" : null);

  if (!role) {
    redirect(ACCESS_PENDING_PATH);
  }

  redirect(`/dashboard/${role}`);
}
