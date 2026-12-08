import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { ResetPasswordForm } from "@/features/authentication/components/reset-password-form";

export const metadata: Metadata = { title: "Set new password" };

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm space-y-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-4" aria-hidden />
          </span>
          <span className="font-heading text-sm font-semibold">Next Chapter</span>
        </Link>
        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Set a new password</h1>
          <p className="text-sm leading-6 text-muted-foreground">Choose a new password for your account.</p>
        </div>
        <ResetPasswordForm />
        <p className="text-sm text-muted-foreground"><Link href="/sign-in" className="underline-offset-4 hover:underline">Back to sign in</Link></p>
      </div>
    </main>
  );
}
