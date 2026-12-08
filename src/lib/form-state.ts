import type { ZodError } from "zod";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialFormState: FormState = { status: "idle" };

export function fieldErrorsFrom(error: ZodError): Record<string, string[]> {
  const flat = error.flatten();

  return Object.fromEntries(
    Object.entries(flat.fieldErrors).filter(
      (entry): entry is [string, string[]] => Array.isArray(entry[1]),
    ),
  );
}

export function errorState(
  error: ZodError | string,
  message = "Check the highlighted fields and try again.",
): FormState {
  if (typeof error === "string") {
    return { status: "error", message: error };
  }

  return {
    status: "error",
    message,
    fieldErrors: fieldErrorsFrom(error),
  };
}

export function successState(message: string): FormState {
  return { status: "success", message };
}

/**
 * Converts a `FormData` instance into a plain object so Zod can validate it.
 * Checkboxes arrive as "on" and are normalised to booleans by the schemas.
 */
export function formValues(formData: FormData): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$ACTION")) {
      continue;
    }

    values[key] = typeof value === "string" ? value : value.name;
  }

  return values;
}

type NullifyValue<V> = undefined extends V
  ? Exclude<V, undefined> | null
  : V;

/**
 * Converts optional `undefined` values to database `null` so a cleared field is
 * persisted as empty rather than left untouched. Required fields are passed
 * through unchanged.
 */
export function nullify<T extends Record<string, unknown>>(
  values: T,
): { [K in keyof T]: NullifyValue<T[K]> } {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      value === undefined ? null : value,
    ]),
  ) as { [K in keyof T]: NullifyValue<T[K]> };
}

export function firstError(state: FormState): string | undefined {
  if (state.message) {
    return state.message;
  }

  const errors = state.fieldErrors;

  if (!errors) {
    return undefined;
  }

  return Object.values(errors).flat()[0];
}
