"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function AccountSwitchBack({ accountId }: { accountId?: string }) {
  const [pending, setPending] = useState(false);

  async function returnToAccount() {
    setPending(true);
    try {
      const { data: current } = await authClient.getSession();
      if (current?.user.id !== accountId) {
        const { data: sessions } = await authClient.multiSession.listDeviceSessions();
        const original = sessions?.find(({ user }) => user.id === accountId);
        if (original) await authClient.multiSession.setActive({ sessionToken: original.session.token });
      }
    } catch {
      // The switch screen handles sessions that have expired.
    }
    window.location.assign("/account/switch");
  }

  return (
    <Button asChild variant="ghost" className="-ml-2 h-9 justify-self-start aria-disabled:opacity-50">
      <Link href={accountId ? "/account/switch" : "/login"} prefetch={false} aria-disabled={pending} onNavigate={(event) => {
        if (!accountId) return;
        event.preventDefault();
        if (!pending) void returnToAccount();
      }}>
        <ArrowLeft aria-hidden="true" />
        {accountId ? "Back to accounts" : "Back to sign in"}
      </Link>
    </Button>
  );
}
