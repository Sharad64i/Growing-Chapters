import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, LogOut, ShieldQuestion } from "lucide-react";

import { SignOutButton } from "@/features/authentication/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Access pending",
  description: "Your Next Chapter account is signed in but not assigned yet.",
};

export const instant = false;

export default async function AccessPendingPage() {
  const context = await getAuthContext();

  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          <span className="font-heading text-sm font-semibold tracking-tight">
            Next Chapter
          </span>
        </Link>

        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <ShieldQuestion className="size-4.5" aria-hidden />
              </span>
              <div className="space-y-1">
                <h1 className="font-heading text-lg font-semibold">
                  Your access is awaiting approval
                </h1>
                <p className="text-sm leading-6 text-muted-foreground">
                  {context
                    ? `You are signed in as ${context.user.email}, but no school role has been assigned yet.`
                    : "You are signed in, but no school role has been assigned yet."}
                </p>
              </div>
            </div>

            <p className="text-sm leading-6 text-muted-foreground">
              Ask your school administrator to assign your role. Once they do,
              sign in again and you will be taken to the correct workspace.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <SignOutButton
                variant="outline"
                className="w-full sm:w-auto"
                label="Sign out"
                icon={<LogOut className="size-3.5" aria-hidden />}
              />
              <Button variant="ghost" className="w-full sm:w-auto" asChild>
                <Link href="/sign-in">Back to sign in</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
