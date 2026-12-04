import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { SessionManagement } from "@/components/account-sessions";
import { SessionManagementSkeleton } from "@/components/account-skeletons";
import { getAccountSessions, recentSessionHours } from "@/lib/account-sessions";
import { requireSession } from "@/lib/session";

export default async function SessionsPage() {
  const session = await requireSession();
  const sessions = getAccountSessions(session.user.id, session.session.id);

  return (
    <AccountDashboard page="/account/sessions" session={session}>
      <Suspense fallback={<SessionManagementSkeleton recentHours={recentSessionHours} />}>
        {sessions.then((entries) => (
          <SessionManagement sessions={entries} currentSessionId={session.session.id} recentHours={recentSessionHours} />
        ))}
      </Suspense>
    </AccountDashboard>
  );
}
