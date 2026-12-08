"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, type ResetState } from "@/features/authentication/server/reset-actions";

const initial: ResetState = { ok: false, message: "" };

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert variant={state.ok ? "default" : "destructive"}>
          <AlertTitle>{state.ok ? "Check your email" : "Could not send reset link"}</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="email">School email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-10" placeholder="you@school.edu" disabled={pending} />
      </div>
      <Button type="submit" size="lg" className="h-10 w-full" disabled={pending}>
        {pending ? <><Loader2 className="size-4 animate-spin" aria-hidden />Sending...</> : "Send reset link"}
      </Button>
    </form>
  );
}
