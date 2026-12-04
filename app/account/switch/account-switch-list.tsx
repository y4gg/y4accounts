"use client";

import { ChevronRight, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingStatus } from "@/components/ui/skeleton";
import { isAccountBanned } from "@/lib/account-policy";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

import { accountIdentityClassName, accountRowClassName } from "./account-switch-card";

export type AccountIdentity = { id: string; name: string; username?: string; email: string };

export function AccountSwitchList({ current, accounts }: {
  current: AccountIdentity;
  accounts: AccountIdentity[] | null;
}) {
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState(false);

  async function switchToAccount(accountId: string) {
    setSwitchError(false);
    setSwitchingTo(accountId);
    try {
      const { data: sessions } = await authClient.multiSession.listDeviceSessions({ fetchOptions: { cache: "no-store" } });
      const target = sessions?.find(({ user }) => user.id === accountId && !isAccountBanned(user));
      if (target) {
        const { data } = await authClient.multiSession.setActive({ sessionToken: target.session.token });
        if (data?.user.id === accountId) {
          window.location.replace("/");
          return;
        }
      }
    } catch {
      // The selected session may have expired since the list loaded.
    }
    setSwitchingTo(null);
    setSwitchError(true);
  }

  return (
    <>
      <ul aria-label="Signed-in accounts" className="divide-y">
        <li className={accountRowClassName}>
          <AccountDetails account={current} />
          <Badge variant="secondary">Current</Badge>
        </li>
        {accounts?.map((account) => (
          <li key={account.id}>
            <button
              type="button"
              className={cn(accountRowClassName, "hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60")}
              disabled={switchingTo !== null}
              aria-label={`Switch to ${account.email}`}
              onClick={() => void switchToAccount(account.id)}
            >
              <AccountDetails account={account} />
              {switchingTo === account.id
                ? <LoaderCircle aria-hidden="true" className="size-4 text-muted-foreground motion-safe:animate-spin" />
                : <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />}
            </button>
          </li>
        ))}
      </ul>
      {switchingTo ? <LoadingStatus>Switching accounts…</LoadingStatus> : null}
      {accounts === null || switchError ? (
        <div className="px-4 pb-4 sm:px-6">
          <Alert variant="destructive">
            <AlertDescription>
              {switchError ? "Couldn’t switch accounts. Refresh the list or sign in again." : "Couldn’t load your other accounts."}
              <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
                Refresh accounts
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : null}
    </>
  );
}

function AccountDetails({ account: { name, username, email } }: { account: AccountIdentity }) {
  return (
    <>
      <Avatar aria-hidden="true" size="lg">
        <AvatarFallback>{(name || email).slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className={accountIdentityClassName}>
        <span className="font-semibold">{name}</span>
        {username ? <span className="text-sm text-muted-foreground">{username}</span> : null}
        <span className="text-sm text-muted-foreground">{email}</span>
      </span>
    </>
  );
}
