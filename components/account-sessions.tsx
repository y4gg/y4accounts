"use client";

import { LogOut, Monitor, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { revokeAccountSessions } from "@/app/account/sessions/actions";
import { AccountActionDialog } from "@/components/account-action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccountSession } from "@/lib/account-sessions";
import { authClient } from "@/lib/auth-client";

const sessionDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const sessionDateTime = new Intl.DateTimeFormat("en", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric", timeZone: "UTC", timeZoneName: "short",
});

export function ActiveSessionSummary({ sessions }: { sessions: AccountSession[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Active sessions</h2></CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          {sessions.map((session) => <SessionRow key={session.id} session={session} />)}
        </ul>
        <div className="grid gap-1 border-t pt-2">
          <Button asChild variant="ghost" className="justify-start gap-3">
            <Link href="/account/sessions">
              <Monitor aria-hidden="true" />
              Manage sessions
            </Link>
          </Button>
          <SignOutButton className="w-full justify-start gap-3" />
        </div>
      </CardContent>
    </Card>
  );
}

export function SessionManagement({ sessions, currentSessionId, recentHours }: {
  sessions: AccountSession[];
  currentSessionId: string;
  recentHours: number;
}) {
  const [feedback, setFeedback] = useState("");
  const hasOtherSessions = sessions.some(({ current }) => !current);

  async function signOut(target: "others" | { sessionId: string }) {
    setFeedback("");
    const { error } = await revokeAccountSessions(currentSessionId, target);
    if (error) return error;
    setFeedback(target === "others" ? "Other sessions signed out." : "Session signed out.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Signed-in devices</h2></CardTitle>
        <CardDescription>Sessions with recorded activity in the past {recentHours} hours are marked Active.</CardDescription>
      </CardHeader>
      <CardContent className="@container/sessions space-y-3">
        <ul className="divide-y">
          {sessions.map((session) => (
            <SessionRow key={session.id} session={session} showActivity>
              {session.current ? <SignOutButton /> : (
                <AccountActionDialog
                  trigger={<Button type="button" variant="outline" aria-label={`Sign out ${session.device}`}>Sign out</Button>}
                  title="Sign out this session?"
                  description={`This will sign out ${session.device} from Y4 Accounts.`}
                  confirmLabel="Sign out"
                  pendingLabel="Signing out…"
                  destructive
                  onConfirm={() => signOut({ sessionId: session.id })}
                />
              )}
            </SessionRow>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          {hasOtherSessions ? (
            <AccountActionDialog
              trigger={<Button type="button" variant="outline">Sign out other sessions</Button>}
              title="Sign out other sessions?"
              description="This will sign out your other devices from Y4 Accounts. You’ll stay signed in here."
              confirmLabel="Sign out other sessions"
              pendingLabel="Signing out…"
              destructive
              onConfirm={() => signOut("others")}
            />
          ) : <p className="text-sm text-muted-foreground">This is your only signed-in session.</p>}
          <div role="status" className="text-sm text-muted-foreground">{feedback}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionRow({ session, showActivity, children }: {
  session: AccountSession;
  showActivity?: boolean;
  children?: ReactNode;
}) {
  const { current, recent, device, mobile, signedInAt, lastActiveAt } = session;
  const Icon = mobile ? Smartphone : Monitor;
  const signedInDate = showActivity ? sessionDateTime : sessionDate;

  return (
    <li className="grid items-start gap-2 py-3 first:pt-0 last:pb-0 @sm/sessions:grid-cols-[minmax(0,1fr)_auto] @sm/sessions:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="gym-icon-tile grid size-8 shrink-0 place-items-center rounded-md">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 space-y-0.5 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-semibold">{device}</p>
            {current ? <Badge variant="secondary">Current</Badge> : null}
            {showActivity && !current && recent ? <Badge variant="secondary">Active</Badge> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Signed in <time dateTime={signedInAt}>{signedInDate.format(new Date(signedInAt))}</time>
          </p>
          {showActivity ? (
            <p className="text-sm text-muted-foreground">
              Last recorded activity <time dateTime={lastActiveAt}>{sessionDateTime.format(new Date(lastActiveAt))}</time>
            </p>
          ) : null}
        </div>
      </div>
      {children ? (
        <div className="ms-11 justify-self-start @sm/sessions:ms-0 @sm/sessions:self-center @sm/sessions:justify-self-end">
          {children}
        </div>
      ) : null}
    </li>
  );
}

function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setError(error.message || "Could not sign out. Try again.");
        return;
      }
      window.location.replace("/login");
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <Button type="button" variant="ghost" className={className} onClick={() => void signOut()} disabled={pending}>
        <LogOut aria-hidden="true" />
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {error ? <p role="alert" className="max-w-52 text-sm wrap-anywhere text-destructive">{error}</p> : null}
    </div>
  );
}
