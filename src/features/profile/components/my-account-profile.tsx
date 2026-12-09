import { UserRound } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AccountProfileForm } from "@/features/profile/components/account-profile-form";
import { getMyAccountProfile } from "@/features/profile/server/queries";

type MyAccountProfileProps = {
  eyebrow: string;
  description: string;
};

export async function MyAccountProfile({ eyebrow, description }: MyAccountProfileProps) {
  const data = await getMyAccountProfile();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title="My profile" description={description} />
      <SectionCard title="Account details" description={data?.schoolName ? `${data.schoolName} account` : "Your Next Chapter account"}>
        {data ? (
          <AccountProfileForm profile={data.profile} email={data.email} />
        ) : (
          <EmptyState icon={UserRound} title="Profile unavailable" description="Sign in again to view your account profile." />
        )}
      </SectionCard>
    </div>
  );
}
