import { AccountDashboard } from "@/components/account-dashboard";
import { AccountSecuritySkeleton, AccountSessionsSkeleton, DeleteAccountSkeleton, ProfileSettingsSkeleton } from "@/components/account-skeletons";
import { LoadingStatus } from "@/components/ui/skeleton";
import { enabledSocialProviders } from "@/lib/auth";

import { AccountSettingsLayout } from "./settings-layout";

export default function Loading() {
  return (
    <AccountDashboard page="/account">
      <LoadingStatus>Loading account settings…</LoadingStatus>
      <AccountSettingsLayout
        profile={<ProfileSettingsSkeleton />}
        security={<AccountSecuritySkeleton providers={enabledSocialProviders} twoFactorEnabled={false} />}
        sessions={<AccountSessionsSkeleton />}
        deleteAccount={<DeleteAccountSkeleton />}
      />
    </AccountDashboard>
  );
}
