"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  GraduationCap,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";

import { SidebarContent } from "@/components/layout/app-sidebar";
import type { ShellIdentity } from "@/components/layout/types";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getNavHref, roleConfigs, roleLabels } from "@/config/navigation";
import { signOut } from "@/features/authentication/server/actions";
import type { DashboardRole } from "@/types/domain";

type TopbarProps = {
  role: DashboardRole;
  pageLabel: string;
  previewMode: boolean;
  identity: ShellIdentity;
  availableRoles: readonly DashboardRole[];
  schoolName: string;
  contextLabel: string;
  onRoleChange: (role: DashboardRole) => void;
};

export function Topbar({
  role,
  pageLabel,
  previewMode,
  identity,
  availableRoles,
  schoolName,
  contextLabel,
  onRoleChange,
}: TopbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const config = roleConfigs[role];

  const displayName = identity.isPreview ? config.previewUser.name : identity.name;
  const displayTitle = identity.isPreview
    ? config.previewUser.title
    : config.label;

  const canSwitchRole = availableRoles.length > 1;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" aria-hidden />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-[286px] max-w-[86vw] gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
          showCloseButton={false}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>
              Main navigation for the selected role.
            </SheetDescription>
          </SheetHeader>
          <SidebarContent
            role={role}
            identity={identity}
            previewMode={previewMode}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            href={config.homeHref}
            className="truncate text-sm font-medium text-foreground hover:underline hover:underline-offset-4"
          >
            {schoolName}
          </Link>
          {previewMode ? (
            <Badge
              variant="outline"
              className="hidden shrink-0 border-warning/30 bg-warning/10 text-[10px] font-medium text-warning-foreground sm:inline-flex"
            >
              Preview
            </Badge>
          ) : null}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {contextLabel}
          <span className="hidden sm:inline"> · {pageLabel}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground"
            >
              <Link
                href={getNavHref(role, "/notifications")}
                aria-label="Notifications"
              >
                <Bell className="size-4.5" aria-hidden />
                {previewMode ? (
                  <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-warning ring-2 ring-background" />
                ) : null}
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notifications</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-10 gap-2 px-1.5 sm:pr-2.5"
              aria-label="Open profile menu"
            >
              <UserAvatar
                name={displayName}
                src={identity.isPreview ? undefined : identity.avatarUrl}
              />
              <span className="hidden max-w-32 truncate text-left text-xs font-medium sm:block">
                {displayName}
              </span>
              <ChevronDown
                className="hidden size-3.5 text-muted-foreground sm:block"
                aria-hidden
              />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="px-2 py-2">
              <span className="flex items-center gap-2">
                <UserAvatar
                  name={displayName}
                  src={identity.isPreview ? undefined : identity.avatarUrl}
                  size="sm"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {displayName}
                  </span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {identity.isPreview
                      ? `${displayTitle} · Preview profile`
                      : identity.email || displayTitle}
                  </span>
                </span>
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {canSwitchRole ? (
              <>
                <DropdownMenuLabel className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                  {previewMode ? "Preview as" : "Switch workspace"}
                </DropdownMenuLabel>
                {availableRoles.map((dashboardRole) => (
                  <DropdownMenuItem
                    key={dashboardRole}
                    onSelect={() => onRoleChange(dashboardRole)}
                    className="gap-2 py-1.5"
                  >
                    <span className="flex size-6 items-center justify-center rounded-md bg-muted">
                      {dashboardRole === "administrator" ? (
                        <GraduationCap className="size-3.5" aria-hidden />
                      ) : (
                        <UserRound className="size-3.5" aria-hidden />
                      )}
                    </span>
                    <span className="flex-1">
                      {roleLabels[dashboardRole]}
                    </span>
                    {role === dashboardRole ? (
                      <Check className="size-4 text-primary" aria-hidden />
                    ) : null}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            ) : null}

            {identity.isPreview ? (
              <>
                <DropdownMenuItem asChild>
                  <Link href="/sign-in" className="gap-2 py-1.5">
                    <UserRound className="size-4" aria-hidden />
                    Sign in / switch account
                  </Link>
                </DropdownMenuItem>
                <div className="px-2 py-1.5 text-[11px] leading-4 text-muted-foreground">
                  Preview profile · sample data only.
                </div>
              </>
            ) : (
              <form action={signOut}>
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full cursor-pointer gap-2 py-1.5">
                    <LogOut className="size-4" aria-hidden />
                    Sign out
                  </button>
                </DropdownMenuItem>
              </form>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
