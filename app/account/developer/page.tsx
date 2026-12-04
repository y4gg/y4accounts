import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { ApplicationsManager } from "@/components/applications-manager";
import { LoadingCard } from "@/components/loading-card";
import { getDeveloperApplications } from "@/lib/data";
import { requireDeveloperSession } from "@/lib/session";

export default async function DeveloperPage() {
  const session = await requireDeveloperSession();

  return (
    <AccountDashboard page="/account/developer" session={session}>
      <Suspense fallback={<LoadingCard title="OAuth clients" message="Loading clients…" />}>
        <DeveloperApplications />
      </Suspense>
    </AccountDashboard>
  );
}

async function DeveloperApplications() {
  const applications = await getDeveloperApplications();
  return <ApplicationsManager applications={applications} developer />;
}
