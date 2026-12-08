"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/shared/submit-button";
import { FormMessage } from "@/components/shared/form-controls";
import { resendInvitationAction, revokeInvitationAction, setAccountAccessAction } from "@/features/accounts/server/actions";
import { initialFormState } from "@/lib/form-state";

export function ResendInvitationButton({ invitationId }: { invitationId: string }) {
  const [state, formAction] = useActionState(resendInvitationAction, initialFormState);
  return <form action={formAction} className="inline-flex items-center gap-2"><input type="hidden" name="invitation_id" value={invitationId} /><SubmitButton pendingLabel="Resending..." variant="outline" size="sm">Resend</SubmitButton><FormMessage state={state} /></form>;
}

export function RevokeInvitationButton({ invitationId }: { invitationId: string }) {
  const [state, formAction] = useActionState(revokeInvitationAction, initialFormState);
  return <form action={formAction} className="inline-flex items-center gap-2"><input type="hidden" name="invitation_id" value={invitationId} /><SubmitButton pendingLabel="Revoking..." variant="ghost" size="sm">Revoke</SubmitButton><FormMessage state={state} /></form>;
}

export function AccountAccessButton({ userId, roleKey, active }: { userId: string; roleKey: string; active: boolean }) {
  const [state, formAction] = useActionState(setAccountAccessAction, initialFormState);
  return <form action={formAction} className="inline-flex items-center gap-2"><input type="hidden" name="user_id" value={userId} /><input type="hidden" name="role_key" value={roleKey} /><input type="hidden" name="action" value={active ? "disable" : "enable"} /><SubmitButton pendingLabel="Saving..." variant={active ? "outline" : "default"} size="sm">{active ? "Disable" : "Reactivate"}</SubmitButton><FormMessage state={state} /></form>;
}
