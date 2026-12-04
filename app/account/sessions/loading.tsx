import { AccountDashboard } from "@/components/account-dashboard";
import { SessionManagementSkeleton } from "@/components/account-skeletons";
import { recentSessionHours } from "@/lib/account-sessions";

export default function Loading() {
  return (
    <AccountDashboard page="/account/sessions">
      <SessionManagementSkeleton recentHours={recentSessionHours} />
    </AccountDashboard>
  );
}
