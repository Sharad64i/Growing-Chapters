"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  GraduationCap,
  Menu,
  UserRound,
} from "lucide-react";

import { SidebarContent } from "@/components/layout/app-sidebar";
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
import {
  dashboardRoles,
  getNavHref,
  roleConfigs,
  roleLabels,
} from "@/config/navigation";
import { previewSchool } from "@/features/dashboard/data/preview";
import type { DashboardRole } from "@/types/domain";

type TopbarProps = {
  role: DashboardRole;
  pageLabel: string;
  previewMode: boolean;
  onRoleChange: (role: DashboardRole) => void;
};

export function Topbar({
  role,
  pageLabel,
  previewMode,
  onRoleChange,
}: TopbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const config = roleConfigs[role];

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
          <SidebarContent role={role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            href={config.homeHref}
            className="truncate text-sm font-medium text-foreground hover:underline hover:underline-offset-4"
          >
            {previewSchool.name}
          </Link>
          <Badge
            variant="outline"
            className="hidden shrink-0 border-warning/30 bg-warning/10 text-[10px] font-medium text-warning-foreground sm:inline-flex"
          >
            Preview
          </Badge>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {previewSchool.academicYear} · {previewSchool.term} ·{" "}
          {previewSchool.campus}
          <span className="hidden sm:inline"> · {pageLabel}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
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
                aria-label="Notifications (4 unread preview notifications)"
              >
                <Bell className="size-4.5" aria-hidden />
                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-warning ring-2 ring-background" />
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
              <UserAvatar name={config.previewUser.name} />
              <span className="hidden max-w-32 truncate text-left text-xs font-medium sm:block">
                {config.previewUser.name}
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
                <UserAvatar name={config.previewUser.name} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {config.previewUser.name}
                  </span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {config.previewUser.title} · Preview profile
                  </span>
                </span>
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {previewMode ? (
              <>
                <DropdownMenuLabel className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                  Preview as
                </DropdownMenuLabel>
                {dashboardRoles.map((dashboardRole) => (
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

            <DropdownMenuItem asChild>
              <Link href="/sign-in" className="gap-2 py-1.5">
                <UserRound className="size-4" aria-hidden />
                Sign in / switch account
              </Link>
            </DropdownMenuItem>
            <div className="px-2 py-1.5 text-[11px] leading-4 text-muted-foreground">
              Preview profile · sample data only.
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
