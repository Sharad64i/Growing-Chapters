"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";

import { SubmitButton } from "@/components/shared/submit-button";
import { initialFormState, type FormState } from "@/lib/form-state";

export function SetCurrentYearButton({
  action,
  id,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  id: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="outline" size="sm" pendingLabel="Updating…">
        <CheckCircle2 className="size-3.5" aria-hidden />
        Make current
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}
    </form>
  );
}
