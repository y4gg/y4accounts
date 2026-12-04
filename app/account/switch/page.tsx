import { headers } from "next/headers";
import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { isAccountBanned } from "@/lib/account-policy";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/session";

import { AccountSwitchCard, AccountSwitchListSkeleton } from "./account-switch-card";
import { AccountSwitchList, type AccountIdentity } from "./account-switch-list";

export default async function SwitchAccountsPage() {
  const session = await requireSession();
  const { id, name, username, email } = session.user;

  return (
    <AccountDashboard page="/account/switch" session={session}>
      <AccountSwitchCard>
        <Suspense fallback={<AccountSwitchListSkeleton />}>
          <SavedAccounts current={{ id, name, username: username ?? undefined, email }} />
        </Suspense>
      </AccountSwitchCard>
    </AccountDashboard>
  );
}

async function SavedAccounts({ current }: { current: AccountIdentity }) {
  const requestHeaders = await headers();
  const sessions = await auth.api.listDeviceSessions({ headers: requestHeaders }).catch(() => null);
  const accounts = sessions?.filter(({ user }) => user.id !== current.id && !isAccountBanned(user))
    .map(({ user }) => ({
      id: user.id,
      name: user.name,
      username: "username" in user && typeof user.username === "string" ? user.username : undefined,
      email: user.email,
    })) ?? null;

  return <AccountSwitchList current={current} accounts={accounts} />;
}
