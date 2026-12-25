"use client";

import { Monitor, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { revokeAccountSessions } from "@/app/account/sessions/actions";
import { AccountActionDialog } from "@/components/account-action-dialog";
import { SessionManagementLayout, SessionRowLayout } from "@/components/account-session-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";
import type { AccountSession } from "@/lib/account-sessions";
import { authClient } from "@/lib/auth-client";

const sessionDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const sessionDateTime = new Intl.DateTimeFormat("en", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric", timeZone: "UTC", timeZoneName: "short",
});

export function ActiveSessionSummary({ sessions }: { sessions: AccountSession[] }) {
  return (
    <Section className="@container/sessions">
      <SectionHeader title="Active sessions" action={(
        <Button asChild variant="outline">
          <Link href="/account/sessions">Manage sessions</Link>
        </Button>
      )} />
      <ul className="segments">
        {sessions.map((session) => <SessionRow key={session.id} session={session} />)}
      </ul>
    </Section>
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
    <SessionManagementLayout
      recentHours={recentHours}
      rows={sessions.map((session) => (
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
      action={hasOtherSessions ? (
        <AccountActionDialog
          trigger={<Button type="button" variant="outline">Sign out other sessions</Button>}
          title="Sign out other sessions?"
          description="This will sign out your other devices from Y4 Accounts. You’ll stay signed in here."
          confirmLabel="Sign out other sessions"
          pendingLabel="Signing out…"
          destructive
          onConfirm={() => signOut("others")}
        />
      ) : null}
      feedback={(
        <p role="status" className="px-1 text-sm text-muted-foreground">
          {feedback || (hasOtherSessions ? "" : "This is your only signed-in session.")}
        </p>
      )}
    />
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
    <SessionRowLayout
      action={children}
      icon={(
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tonal">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="font-medium">{device}</p>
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
    </SessionRowLayout>
  );
}

function SignOutButton() {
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
      <Button type="button" variant="outline" onClick={() => void signOut()} disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {error ? <p role="alert" className="max-w-52 text-sm wrap-anywhere text-destructive">{error}</p> : null}
    </div>
  );
}
