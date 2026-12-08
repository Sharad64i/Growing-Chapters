import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModulePlaceholderPage } from "@/components/shared/module-placeholder-page";
import {
  dashboardModuleByKey,
  dashboardModules,
  isDashboardModuleKey,
} from "@/config/modules";
import { dashboardRoles, isDashboardRole } from "@/config/navigation";
import { requireRoleAccess } from "@/lib/auth/guards";

type ModulePageProps = {
  params: Promise<{ role: string; module: string }>;
};

/**
 * Module pages resolve their role and module from the URL and will become
 * tenant-aware. They are intentionally request-bound rather than prerendered.
 *
 * Valid role/module pairs are enumerated so unknown combinations are rejected
 * at routing time with a real 404, before the streaming shell can flush.
 */
export const instant = false;

export function generateStaticParams() {
  return dashboardRoles.flatMap((role) =>
    dashboardModules.map((entry) => ({ role, module: entry.key })),
  );
}

export async function generateMetadata({
  params,
}: ModulePageProps): Promise<Metadata> {
  const { role, module } = await params;

  if (!isDashboardRole(role) || !isDashboardModuleKey(module)) {
    notFound();
  }

  return { title: dashboardModuleByKey.get(module)?.name ?? "Module" };
}

export default async function ModulePage({ params }: ModulePageProps) {
  const { role, module } = await params;

  if (!isDashboardRole(role) || !isDashboardModuleKey(module)) {
    notFound();
  }

  await requireRoleAccess(role);

  return <ModulePlaceholderPage moduleKey={module} role={role} />;
}
