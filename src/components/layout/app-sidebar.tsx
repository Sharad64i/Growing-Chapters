"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, ShieldCheck } from "lucide-react";

import type { ShellIdentity } from "@/components/layout/types";
import { getNavHref, roleConfigs } from "@/config/navigation";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "cn";
import type { DashboardRole } from "@/types/domain";

function isItemActive(pathname: string, href: string) {
  if (href.startsWith("/dashboard")) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

type SidebarContentProps = {
  role: DashboardRole;
  identity: ShellIdentity;
  previewMode: boolean;
  onNavigate?: () => void;
};

export function SidebarContent({
  role,
  identity,
  previewMode,
  onNavigate,
}: SidebarContentProps) {
  const pathname = usePathname();
  const config = roleConfigs[role];

  const displayName = identity.isPreview ? config.previewUser.name : identity.name;
  const displayTitle = identity.isPreview
    ? config.previewUser.title
    : config.label;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <GraduationCap className="size-4.5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-heading text-sm font-semibold tracking-tight">
            Next Chapter
          </p>
          <p className="truncate text-[11px] text-sidebar-foreground/55">
            Student journey platform
          </p>
        </div>
      </div>

      <div className="shrink-0 px-3 pt-4">
        <div className="rounded-lg bg-sidebar-accent/55 px-3 py-2.5 ring-1 ring-sidebar-border">
          <p className="text-[10px] font-medium tracking-[0.14em] text-sidebar-foreground/50 uppercase">
            Viewing as
          </p>
          <p className="mt-1 text-sm font-medium text-sidebar-accent-foreground">
            {config.label}
          </p>
          <p className="mt-0.5 text-xs leading-4 text-sidebar-foreground/60">
            {config.description}
          </p>
        </div>
      </div>

      <nav
        className="flex-1 overflow-y-auto px-3 py-4"
        aria-label="Main navigation"
      >
        <div className="space-y-5">
          {config.navigation.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[10px] font-medium tracking-[0.14em] text-sidebar-foreground/40 uppercase">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const href = getNavHref(role, item.href);
                  const active = isItemActive(pathname, href);
                  const Icon = item.icon;

                  return (
                    <li key={`${group.label}-${item.label}`}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex h-8 items-center gap-2.5 rounded-md px-3 text-[13px] font-medium transition-colors",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--sidebar-primary)]"
                            : "text-sidebar-foreground/65 hover:bg-sidebar-accent/45 hover:text-sidebar-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active
                              ? "text-sidebar-primary"
                              : "text-sidebar-foreground/45 group-hover:text-sidebar-foreground/75",
                          )}
                          aria-hidden
                        />
                        <span className="truncate">{item.label}</span>
                        {item.badge ? (
                          <span className="numeric ml-auto rounded-full bg-sidebar-foreground/10 px-1.5 py-0.5 text-[10px] font-medium text-sidebar-foreground/75">
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        {previewMode ? (
          <div className="mb-2 flex items-center gap-1.5 rounded-md bg-sidebar-accent/40 px-2.5 py-2 text-[11px] text-sidebar-foreground/60">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span>Preview environment · sample data</span>
          </div>
        ) : null}
        <div className="flex items-center gap-2.5 rounded-md px-1 py-1.5">
          <UserAvatar
            name={displayName}
            src={identity.isPreview ? undefined : identity.avatarUrl}
            size="sm"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-sidebar-foreground">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-sidebar-foreground/50">
              {displayTitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
