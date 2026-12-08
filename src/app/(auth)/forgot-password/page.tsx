import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { ForgotPasswordForm } from "@/features/authentication/components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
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
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Reset your password</h1>
          <p className="text-sm leading-6 text-muted-foreground">Enter your school email and we’ll send a password reset link.</p>
        </div>
        <ForgotPasswordForm />
        <p className="text-sm text-muted-foreground"><Link href="/sign-in" className="underline-offset-4 hover:underline">Back to sign in</Link></p>
      </div>
    </main>
  );
}
