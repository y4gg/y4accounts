import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { SessionManagement } from "@/components/account-sessions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { getAccountSessions, recentSessionHours } from "@/lib/account-sessions";
import { requireSession } from "@/lib/session";

export default async function SessionsPage() {
  const session = await requireSession();
  const sessions = getAccountSessions(session.user.id, session.session.id);

  return (
    <AccountDashboard page="/account/sessions" session={session}>
      <Suspense fallback={<SessionManagementSkeleton />}>
        {sessions.then((entries) => (
          <SessionManagement sessions={entries} currentSessionId={session.session.id} recentHours={recentSessionHours} />
        ))}
      </Suspense>
    </AccountDashboard>
  );
}

function SessionManagementSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Signed-in devices</h2></CardTitle>
        <Skeleton className="my-1 h-4 w-96 max-w-full" />
      </CardHeader>
      <CardContent className="@container/sessions min-h-20">
        <LoadingStatus>Loading sessions…</LoadingStatus>
        <div className="grid items-start gap-2 @sm/sessions:grid-cols-[minmax(0,1fr)_auto] @sm/sessions:gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <Skeleton className="size-8 shrink-0 rounded-md" />
            <div className="grid min-w-0 flex-1 gap-2 py-1">
              <Skeleton className="h-4 w-36 max-w-full" />
              <Skeleton className="h-3 w-48 max-w-full" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
          </div>
          <Skeleton className="ms-11 h-11 w-20 rounded-xl @sm/sessions:ms-0 @sm/sessions:self-center" />
        </div>
      </CardContent>
    </Card>
  );
}
