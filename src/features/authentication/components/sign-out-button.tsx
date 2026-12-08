"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/authentication/server/actions";

type SignOutButtonProps = {
  className?: string;
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  icon?: React.ReactNode;
};

function SubmitButton({
  label,
  variant,
  size,
  className,
  icon,
}: Required<Pick<SignOutButtonProps, "label">> &
  Omit<SignOutButtonProps, "label">) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
    >
      {icon}
      {pending ? "Signing out…" : label}
    </Button>
  );
}

/**
 * Submits a server action so the session is revoked on the server before the
 * browser navigates. Works without JavaScript as a normal form POST.
 */
export function SignOutButton({
  className,
  label = "Sign out",
  variant = "ghost",
  size,
  icon,
}: SignOutButtonProps) {
  return (
    <form action={signOut}>
      <SubmitButton
        label={label}
        variant={variant}
        size={size}
        className={className}
        icon={icon}
      />
    </form>
  );
}
