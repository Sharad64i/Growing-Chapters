import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listGuardiansForAdmin } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Parents & guardians" };
export const instant = false;
const BASE_PATH = "/dashboard/administrator/parents";

export default async function ParentsPage() {
  await requireRoleAccess("administrator");
  const guardians = await listGuardiansForAdmin();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="People" title="Parents & guardians" description="Manage guardian records, linked students, and portal access." actions={<Button asChild><Link href={`${BASE_PATH}/new`}><Plus className="size-4" aria-hidden />Add guardian</Link></Button>} />

      {guardians.length === 0 ? (
        <EmptyState icon={Users} title="No guardians yet" description="Add a guardian record and link them to a student." />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guardian</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Linked students</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {guardians.map((g) => (
                <TableRow key={g.id}>
                  <TableCell><Link href={`${BASE_PATH}/${g.id}`} className="font-medium hover:underline">{g.first_name} {g.last_name}</Link></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{g.email || g.phone || "—"}</TableCell>
                  <TableCell>{g.linkedStudentsCount}</TableCell>
                  <TableCell>{g.user_id ? <Badge>Linked</Badge> : <Badge variant="outline">No account</Badge>}</TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="sm" asChild><Link href={`${BASE_PATH}/${g.id}`}>View</Link></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
