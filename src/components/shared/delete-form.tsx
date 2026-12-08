"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";

import { SubmitButton } from "@/components/shared/submit-button";
import { initialFormState, type FormState } from "@/lib/form-state";

type DeleteFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  id?: string;
  fields?: Record<string, string>;
  label: string;
  confirmMessage: string;
  className?: string;
};

/**
 * Destructive action with an explicit confirmation. The server action receives
 * the id from a hidden field, and every action re-checks permissions and the
 * caller's school before deleting.
 */
export function DeleteForm({
  action,
  id,
  fields,
  label,
  confirmMessage,
  className,
}: DeleteFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      {Object.entries(fields ?? {}).map(([fieldName, value]) => (
        <input
          key={fieldName}
          type="hidden"
          name={fieldName}
          value={value}
        />
      ))}
      <SubmitButton variant="ghost" size="sm" pendingLabel="Removing…">
        <Trash2 className="size-3.5" aria-hidden />
        {label}
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <p className="mt-1 max-w-56 text-xs text-destructive">{state.message}</p>
      ) : null}
    </form>
  );
}
