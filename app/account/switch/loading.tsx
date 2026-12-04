import { AccountDashboard } from "@/components/account-dashboard";

import { AccountSwitchCard, AccountSwitchListSkeleton } from "./account-switch-card";

export default function Loading() {
  return (
    <AccountDashboard page="/account/switch">
      <AccountSwitchCard>
        <AccountSwitchListSkeleton />
      </AccountSwitchCard>
    </AccountDashboard>
  );
}
