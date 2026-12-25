"use client";

import { ChevronDown, ExternalLink, LogOut, UserPlus } from "lucide-react";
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
type AccountAction =
  | { kind: "switch"; sessionToken: string }
  | { kind: "sign-out"; sessionToken: string | null };
const accountListFreshnessMs = 5_000;

export function AccountSwitcher({ currentAccount }: { currentAccount: AccountIdentity }) {
  const [accounts, setAccounts] = useState<SignedInAccount[]>([]);
  const [listError, setListError] = useState(false);
  const [pendingAction, setPendingAction] = useState<AccountAction["kind"] | null>(null);
  const [actionError, setActionError] = useState("");
  const actionInProgress = useRef(false);
  const listRequest = useRef({ pending: false, lastLoadedAt: 0 });
  const menuContent = useRef<HTMLDivElement>(null);

  async function loadAccounts() {
    const request = listRequest.current;
    if (actionInProgress.current || request.pending || Date.now() - request.lastLoadedAt < accountListFreshnessMs) return;
    request.pending = true;
    setListError(false);
    try {
      const deviceAccounts = await getDeviceAccounts();
      if (request !== listRequest.current) return;
      setAccounts(deviceAccounts.filter(({ id }) => id !== currentAccount.id));
      request.lastLoadedAt = Date.now();
    } catch {
      if (request === listRequest.current) setListError(true);
    } finally {
      request.pending = false;
    }
  }

  async function updateAccount(accountId: string, { kind, sessionToken }: AccountAction) {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    listRequest.current = { pending: false, lastLoadedAt: 0 };
    setPendingAction(kind);
    setActionError("");

    let succeeded = false;
    try {
      if (kind === "switch") {
        const { data } = await authClient.multiSession.setActive({ sessionToken });
        succeeded = data?.user.id === accountId;
      } else {
        succeeded = await signOutAccount(accountId, sessionToken);
      }
    } catch {
      // Refresh the list after an unsuccessful action in case a session expired.
    }

    if (succeeded && (kind === "switch" || accountId === currentAccount.id)) {
      window.location.replace("/");
      return;
    }

    actionInProgress.current = false;
    setPendingAction(null);
    if (!succeeded) {
      setActionError(kind === "switch" ? "Couldn’t switch accounts. Try again." : "Couldn’t sign out this account. Try again.");
      void loadAccounts();
      return;
    }

    if (menuContent.current?.contains(document.activeElement)) menuContent.current.focus();
    setAccounts((previous) => previous.filter(({ id }) => id !== accountId));
  }

  return (
    <DropdownMenu onOpenChange={(open) => {
      if (open) void loadAccounts();
    }}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="focus-ring flex min-h-11 min-w-0 items-center gap-2 rounded-md text-left text-brand-foreground"
          aria-label={`Switch account, current account ${currentAccount.email}`}
          onPointerEnter={() => void loadAccounts()}
          onFocus={() => void loadAccounts()}
        >
          <AccountAvatar account={currentAccount} />
          <span className="hidden max-w-40 truncate text-[0.9375rem] font-semibold lg:block">{currentAccount.name}</span>
          <ChevronDown className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={menuContent}
        align="end"
        sideOffset={6}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-md p-1.5 motion-reduce:animate-none"
      >
        <DropdownMenuRadioGroup value={currentAccount.id} aria-label="Signed-in accounts">
          {[{ ...currentAccount, sessionToken: null }, ...accounts].map(({ sessionToken, ...account }) => (
            <div key={account.id} role="none" className="grid grid-cols-[minmax(0,1fr)_auto] gap-1">
              <DropdownMenuRadioItem
                value={account.id}
                textValue={account.email}
                className="rounded-md focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
                disabled={pendingAction !== null}
                onSelect={sessionToken ? (event) => {
                  event.preventDefault();
                  void updateAccount(account.id, { kind: "switch", sessionToken });
                } : undefined}
              >
                <AccountLabel account={account} />
              </DropdownMenuRadioItem>
              <DropdownMenuItem
                asChild
                className="size-10 cursor-pointer justify-center self-center rounded-md p-0 text-muted-foreground focus:text-destructive"
                disabled={pendingAction !== null}
                onSelect={(event) => {
                  event.preventDefault();
                  void updateAccount(account.id, { kind: "sign-out", sessionToken });
                }}
              >
                <button type="button" aria-label={`Sign out ${account.email}`} title={`Sign out ${account.email}`}>
                  <LogOut className="text-current" aria-hidden="true" />
                </button>
              </DropdownMenuItem>
            </div>
          ))}
          {listError ? (
            <p role="status" className="px-2 py-1.5 text-sm text-muted-foreground">
              Couldn’t load accounts. Reopen the menu to retry.
            </p>
          ) : null}
        </DropdownMenuRadioGroup>
        {pendingAction ? (
          <p role="status" className="px-2 py-1.5 text-sm text-muted-foreground">
            {pendingAction === "switch" ? "Switching accounts…" : "Signing out…"}
          </p>
        ) : null}
        {actionError ? <p role="alert" className="px-2 py-1.5 text-sm text-destructive">{actionError}</p> : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-10 rounded-md" disabled={pendingAction !== null}>
          <Link href="/login?switch=true" prefetch={false}>
            <UserPlus aria-hidden="true" />
            Sign in to another account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-10 rounded-md">
          <a href="https://y4.gg" target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" />
            y4 websites
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

async function getDeviceAccounts(): Promise<SignedInAccount[]> {
  const { data } = await authClient.multiSession.listDeviceSessions({
    fetchOptions: { cache: "no-store" },
  });
  if (!data) throw new Error("Couldn’t load accounts.");
  return data.map(({ session, user: { id, name, email } }) => ({ id, name, email, sessionToken: session.token }));
}

async function signOutAccount(accountId: string, sessionToken: string | null) {
  const deviceAccounts = sessionToken ? [] : await getDeviceAccounts();
  const token = sessionToken ?? deviceAccounts.find(({ id }) => id === accountId)?.sessionToken;
  if (token) {
    const { data } = await authClient.multiSession.revoke({ sessionToken: token });
    return data?.status === true;
  }

  // The active session can be missing from the device list, for example when it reached its limit.
  const { data: active } = await authClient.getSession({ query: { disableCookieCache: true, disableRefresh: true } });
  if (active?.user.id !== accountId) return false;

  const { data } = await authClient.revokeSession({ token: active.session.token });
  if (!data?.status) return false;

  for (const account of deviceAccounts) {
    try {
      const { data: next } = await authClient.multiSession.setActive({ sessionToken: account.sessionToken });
      if (next?.user.id === account.id) break;
    } catch {
      // Try the next account if this session is unavailable.
    }
  }
  return true;
}

function AccountAvatar({ account: { name, email } }: { account: AccountIdentity }) {
  return (
    <Avatar aria-hidden="true">
      <AvatarFallback>{(name || email).slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

function AccountLabel({ account }: { account: AccountIdentity }) {
  const { name, email } = account;
  return (
    <>
      <AccountAvatar account={account} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-foreground">{name}</span>
        <span className="block truncate text-sm leading-tight font-normal text-muted-foreground">{email}</span>
      </span>
    </>
  );
}
