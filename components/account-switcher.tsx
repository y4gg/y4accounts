"use client";

import { ChevronsUpDown, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

export type AccountIdentity = { id: string; name: string; email: string };
type SignedInAccount = AccountIdentity & { sessionToken: string };

export function AccountSwitcher({ currentAccount, onNavigate }: {
  currentAccount: AccountIdentity;
  onNavigate?: () => void;
}) {
  const [accounts, setAccounts] = useState<SignedInAccount[] | "loading" | "error">("loading");
  const [switchStatus, setSwitchStatus] = useState<"idle" | "switching" | "error">("idle");
  const switching = switchStatus === "switching";
  const listRequest = useRef<AbortController | null>(null);

  async function loadAccounts() {
    setAccounts("loading");
    const request = new AbortController();
    listRequest.current = request;
    try {
      const { data } = await authClient.multiSession.listDeviceSessions({
        fetchOptions: { cache: "no-store", signal: request.signal },
      });
      if (request.signal.aborted) return;
      setAccounts(data ? data.flatMap(({ session, user: { id, name, email } }) => (
        id === currentAccount.id ? [] : [{ id, name, email, sessionToken: session.token }]
      )) : "error");
    } catch {
      if (!request.signal.aborted) setAccounts("error");
    }
  }

  async function switchToAccount(account: SignedInAccount) {
    setSwitchStatus("switching");
    try {
      const { data } = await authClient.multiSession.setActive({ sessionToken: account.sessionToken });
      if (data?.user.id === account.id) {
        window.location.replace("/");
        return;
      }
    } catch {
      // The session may have expired since the dropdown opened.
    }
    setSwitchStatus("error");
  }

  return (
    <DropdownMenu onOpenChange={(open) => {
      if (open) {
        setSwitchStatus("idle");
        void loadAccounts();
      } else {
        listRequest.current?.abort();
      }
    }}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="gym-nav-item gym-focus w-full text-left disabled:opacity-60"
          aria-label={`Switch account, current account ${currentAccount.email}`}
          disabled={switching}
        >
          <AccountLabel account={currentAccount} />
          <ChevronsUpDown className="size-4 shrink-0" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="top"
        sideOffset={6}
        className="w-(--radix-dropdown-menu-trigger-width) rounded-xl p-1.5 motion-reduce:animate-none"
      >
        <DropdownMenuRadioGroup value={currentAccount.id} aria-label="Signed-in accounts">
          <DropdownMenuRadioItem value={currentAccount.id} textValue={currentAccount.email} className="rounded-lg" disabled={switching}>
            <AccountLabel account={currentAccount} />
          </DropdownMenuRadioItem>
          {Array.isArray(accounts) ? accounts.map((account) => (
            <DropdownMenuRadioItem
              key={account.id}
              value={account.id}
              textValue={account.email}
              className="rounded-lg"
              disabled={switching}
              onSelect={(event) => {
                event.preventDefault();
                void switchToAccount(account);
              }}
            >
              <AccountLabel account={account} />
            </DropdownMenuRadioItem>
          )) : (
            <p role="status" className="px-2 py-1.5 text-sm text-muted-foreground">
              {accounts === "loading" ? "Loading accounts…" : "Couldn’t load accounts. Reopen the menu to retry."}
            </p>
          )}
        </DropdownMenuRadioGroup>
        {switching ? <p role="status" className="px-2 py-1.5 text-sm text-muted-foreground">Switching accounts…</p> : null}
        {switchStatus === "error" ? <p role="alert" className="px-2 py-1.5 text-sm text-destructive">Couldn’t switch accounts. Try again.</p> : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-10 rounded-lg" disabled={switching}>
          <Link href="/login?switch=true" prefetch={false} onNavigate={onNavigate}>
            <UserPlus aria-hidden="true" />
            Sign in to another account
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountLabel({ account: { name, email } }: { account: AccountIdentity }) {
  return (
    <>
      <Avatar aria-hidden="true">
        <AvatarFallback>{(name || email).slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-foreground">{name}</span>
        <span className="block truncate text-sm leading-tight font-normal text-muted-foreground">{email}</span>
      </span>
    </>
  );
}
