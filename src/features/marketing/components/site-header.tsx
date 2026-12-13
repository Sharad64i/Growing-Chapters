import Link from "next/link";
import { GraduationCap, Menu } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { isDemoMode } from "@/lib/env";
import { navLinks } from "@/features/marketing/content";

export const primaryCta = isDemoMode
  ? { href: "/dashboard/administrator", label: "Explore the preview" }
  : { href: "/dashboard", label: "Open your workspace" };

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-sm font-semibold tracking-tight">
              Next Chapter
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Student journey platform
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          {isDemoMode ? (
            <Badge
              variant="outline"
              className="hidden text-[10px] tracking-[0.08em] uppercase sm:inline-flex"
            >
              Preview
            </Badge>
          ) : null}

          <ThemeToggle />

          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button size="sm" className="hidden sm:inline-flex" asChild>
            <Link href={primaryCta.href}>{primaryCta.label}</Link>
          </Button>

          <details className="relative lg:hidden">
            <summary
              className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-5" aria-hidden />
            </summary>
            <div className="absolute top-[calc(100%+8px)] right-0 w-64 rounded-xl border border-border bg-popover p-2 shadow-[0_12px_32px_rgba(31,41,51,0.12)]">
              <nav className="flex flex-col" aria-label="Mobile">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={primaryCta.href}>{primaryCta.label}</Link>
                </Button>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
