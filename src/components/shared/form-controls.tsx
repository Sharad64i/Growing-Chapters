import { AlertCircle, CheckCircle2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";

type BaseFieldProps = {
  name: string;
  label: string;
  errors?: string[];
  hint?: string;
  required?: boolean;
  className?: string;
};

function FieldShell({
  id,
  label,
  hint,
  errors,
  required,
  className,
  children,
}: BaseFieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        ) : null}
      </Label>
      {children}
      {errors?.length ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {errors[0]}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({
  name,
  label,
  errors,
  hint,
  required,
  className,
  type = "text",
  defaultValue,
  placeholder,
  autoComplete,
  inputMode,
  max,
  min,
  step,
  maxLength,
  disabled,
}: BaseFieldProps & {
  type?: React.ComponentProps<"input">["type"];
  defaultValue?: string | number | null;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: React.ComponentProps<"input">["inputMode"];
  max?: string | number;
  min?: string | number;
  step?: string | number;
  maxLength?: number;
  disabled?: boolean;
}) {
  const id = `field-${name}`;

  return (
    <FieldShell
      id={id}
      name={name}
      label={label}
      hint={hint}
      errors={errors}
      required={required}
      className={className}
    >
      <Input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue ?? undefined}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        max={max}
        min={min}
        step={step}
        maxLength={maxLength}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(errors?.length)}
        aria-describedby={errors?.length ? `${id}-error` : undefined}
        className="h-9"
      />
    </FieldShell>
  );
}

export function TextareaField({
  name,
  label,
  errors,
  hint,
  required,
  className,
  defaultValue,
  placeholder,
  rows = 3,
}: BaseFieldProps & {
  defaultValue?: string | null;
  placeholder?: string;
  rows?: number;
}) {
  const id = `field-${name}`;

  return (
    <FieldShell
      id={id}
      name={name}
      label={label}
      hint={hint}
      errors={errors}
      required={required}
      className={className}
    >
      <Textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? undefined}
        placeholder={placeholder}
        required={required}
        aria-invalid={Boolean(errors?.length)}
        aria-describedby={errors?.length ? `${id}-error` : undefined}
      />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  errors,
  hint,
  required,
  className,
  defaultValue,
  value,
  onChange,
  options,
  placeholder,
  emptyLabel,
  disabled,
}: BaseFieldProps & {
  defaultValue?: string | null;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  emptyLabel?: string;
  disabled?: boolean;
}) {
  const id = `field-${name}`;

  return (
    <FieldShell
      id={id}
      name={name}
      label={label}
      hint={hint}
      errors={errors}
      required={required}
      className={className}
    >
      <select
        id={id}
        name={name}
        {...(value !== undefined
          ? { value }
          : { defaultValue: defaultValue ?? "" })}
        onChange={onChange}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(errors?.length)}
        aria-describedby={errors?.length ? `${id}-error` : undefined}
        className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
      >
        {emptyLabel ? <option value="">{emptyLabel}</option> : null}
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  className?: string;
}) {
  const id = `field-${name}`;

  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 rounded border-input accent-primary"
      />
      <div className="space-y-0.5">
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
        {hint ? (
          <p className="text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

export function FormMessage({ state }: { state: { status: string; message?: string } }) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  const isError = state.status === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
        isError
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-success/30 bg-success/5 text-foreground",
      )}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      )}
      <span>{state.message}</span>
    </div>
  );
}
