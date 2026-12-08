import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountAccessButton, ResendInvitationButton, RevokeInvitationButton } from "@/features/accounts/components/invitation-actions";
import { InviteSchoolAdminForm } from "@/features/accounts/components/invite-school-admin-form";
import { listAccountManagementRows, listInvitations } from "@/features/accounts/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "User management" };
export const instant = false;

export default async function UserManagementPage() {
  const context = await requireRoleAccess("administrator");
  const [rows, invitations] = await Promise.all([listAccountManagementRows(), listInvitations()]);
  const isPlatformAdmin = context.roleKeys.includes("platform_admin");

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administration" title="User management" description="Manage account access, invitations, and school user records." />

      {isPlatformAdmin ? (
        <SectionCard title="Invite school administrator" description="Platform administrators can invite school administrators for this school.">
          <InviteSchoolAdminForm />
        </SectionCard>
      ) : null}

      <SectionCard title="Accounts" description="Teachers, students, and guardians in this school.">
        <div className="rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Invitation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell>{row.accountType}</TableCell>
                  <TableCell className="text-muted-foreground">{row.email ?? "—"}</TableCell>
                  <TableCell><Badge variant="outline">{row.invitationStatus}</Badge></TableCell>
                  <TableCell>{row.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                  <TableCell className="text-right">
                    {row.userId ? <AccountAccessButton userId={row.userId} roleKey={row.roleKey} active={row.active} /> : <span className="text-xs text-muted-foreground">No account</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </SectionCard>

      <SectionCard title="Invitations" description="Pending and recent invitations.">
        {invitations.length === 0 ? <p className="text-sm text-muted-foreground">No invitations yet.</p> : (
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Last sent</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {invitations.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.email}</TableCell>
                    <TableCell>{inv.role_key}</TableCell>
                    <TableCell><Badge variant="outline">{inv.status}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{new Date(inv.last_sent_at).toLocaleString()}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {inv.status !== "revoked" ? <ResendInvitationButton invitationId={inv.id} /> : null}
                      {inv.status === "pending" ? <RevokeInvitationButton invitationId={inv.id} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
