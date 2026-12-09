import type { Metadata } from "next";

import { MyAccountProfile } from "@/features/profile/components/my-account-profile";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "My profile" };
export const instant = false;

export default async function AdministratorProfilePage() {
  await requireRoleAccess("administrator");
  return <MyAccountProfile eyebrow="Account" description="Update your personal account details." />;
}
