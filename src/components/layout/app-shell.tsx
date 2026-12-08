"use client";

import { usePathname, useRouter } from "next/navigation";

import { SidebarContent } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { AppShellProps } from "@/components/layout/types";
import { dashboardRoles, getNavHref, roleConfigs } from "@/config/navigation";
import type { DashboardRole } from "@/types/domain";

function readRoleFromPathname(pathname: string): DashboardRole | null {
  return (
    dashboardRoles.find(
      (candidate) =>
        pathname === `/dashboard/${candidate}` ||
        pathname.startsWith(`/dashboard/${candidate}/`),
    ) ?? null
  );
}

/**
 * The most specific navigation item wins, so `/students/new` is labelled
 * "Students" rather than falling back to the dashboard title.
 */
function readPageLabel(pathname: string, role: DashboardRole): string {
  const config = roleConfigs[role];
  const items = config.navigation.flatMap((group) => group.items);

  const candidates = items
    .map((item) => ({ label: item.label, href: getNavHref(role, item.href) }))
    .filter(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length);

  return candidates[0]?.label ?? "Dashboard";
}

export function AppShell({
  children,
  previewMode,
  identity,
  availableRoles,
  schoolName,
  contextLabel,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const role = readRoleFromPathname(pathname) ?? "administrator";
  const pageLabel = readPageLabel(pathname, role);

  function handleRoleChange(nextRole: DashboardRole) {
    router.push(roleConfigs[nextRole].homeHref);
  }

  return (
    <div className="flex min-h-svh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-svh w-[272px] shrink-0 border-r border-sidebar-border lg:block">
        <SidebarContent
          role={role}
          identity={identity}
          previewMode={previewMode}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          role={role}
          pageLabel={pageLabel}
          previewMode={previewMode}
          identity={identity}
          availableRoles={availableRoles}
          schoolName={schoolName}
          contextLabel={contextLabel}
          onRoleChange={handleRoleChange}
        />
        <main
          id="main-content"
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
        <footer className="border-t border-border px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-1 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>Next Chapter · Student journey platform</p>
            <p>
              {previewMode ? "Preview build · sample data only" : schoolName}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
