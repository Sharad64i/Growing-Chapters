import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  HeartHandshake,
} from "lucide-react";

import { SignInForm } from "@/features/authentication/components/sign-in-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSupabasePublicConfig, isDemoMode } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Next Chapter school workspace.",
};

/**
 * Sign-in is intentionally request-bound: it reads the session cookie to skip
 * the form for already-authenticated users and reads the `next` search param.
 */
export const instant = false;

type SignInPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

const journeyPoints = [
  {
    icon: BookOpen,
    title: "Academic operations",
    detail: "Attendance, timetable, assessment and progress in one place.",
  },
  {
    icon: HeartHandshake,
    title: "Whole-child support",
    detail: "Wellbeing, safety and life skills alongside academic growth.",
  },
  {
    icon: Compass,
    title: "A path forward",
    detail: "Personalised learning and career guidance from Class 1 to 12.",
  },
];

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const nextParam =
    typeof params.next === "string" ? params.next : undefined;
  const redirectTo = safeRedirectPath(nextParam, "/dashboard");
  const hasSupabaseConfig = Boolean(getSupabasePublicConfig());

  const supabase = await createClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect(redirectTo);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex xl:p-14">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block font-heading text-sm font-semibold tracking-tight">
              Next Chapter
            </span>
            <span className="block text-[11px] text-sidebar-foreground/55">
              Student journey platform
            </span>
          </span>
        </Link>

        <div className="max-w-lg space-y-8">
          <div className="space-y-4">
            <p className="text-[11px] font-medium tracking-[0.16em] text-sidebar-primary uppercase">
              From Class 1 to Class 12
            </p>
            <h1 className="font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl">
              Every student has a next chapter.
            </h1>
            <p className="max-w-md text-sm leading-6 text-sidebar-foreground/65">
              One connected platform for the academic, personal and future
              journey of every learner.
            </p>
          </div>

          <ul className="space-y-4">
            {journeyPoints.map((point) => {
              const Icon = point.icon;

              return (
                <li key={point.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{point.title}</p>
                    <p className="text-xs leading-5 text-sidebar-foreground/55">
                      {point.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-sidebar-border pt-5">
          <p className="text-xs text-sidebar-foreground/45">
            Northfield International School · Preview environment
          </p>
        </div>
      </aside>

      <main className="flex min-h-svh flex-col px-6 py-8 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="size-4" aria-hidden />
            </span>
            <span className="font-heading text-sm font-semibold">
              Next Chapter
            </span>
          </Link>
          <Badge variant="outline">Preview</Badge>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
              Welcome back
            </p>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Sign in to your workspace
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Use the school email address connected to your Next Chapter
              account.
            </p>
          </div>

          <div className="mt-7 space-y-4">
            {!hasSupabaseConfig ? (
              <Alert>
                <AlertTitle>Supabase is not connected</AlertTitle>
                <AlertDescription>
                  Add{" "}
                  <code className="font-mono text-[11px]">
                    NEXT_PUBLIC_SUPABASE_URL
                  </code>{" "}
                  and{" "}
                  <code className="font-mono text-[11px]">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </code>{" "}
                  to <code className="font-mono text-[11px]">.env.local</code>{" "}
                  to enable real sign-in.
                </AlertDescription>
              </Alert>
            ) : null}

            <SignInForm
              redirectTo={redirectTo}
              disabled={!hasSupabaseConfig}
            />

            {isDemoMode ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[11px] text-muted-foreground">
                    or explore the design
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-10 w-full"
                  asChild
                >
                  <Link href="/dashboard/administrator">
                    Continue to preview dashboard
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
                <p className="text-center text-[11px] leading-5 text-muted-foreground">
                  Preview mode bypasses authentication for design review. Set{" "}
                  <code className="font-mono">NEXT_PUBLIC_DEMO_MODE=false</code>{" "}
                  before deploying.
                </p>
              </>
            ) : null}
          </div>

          <p className="mt-10 text-center text-[11px] leading-5 text-muted-foreground">
            Preview build · No real accounts are created on this screen.
          </p>
        </div>

        <footer className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>© 2026 Next Chapter</span>
          <span>Foundation · Day 1</span>
        </footer>
      </main>
    </div>
  );
}
