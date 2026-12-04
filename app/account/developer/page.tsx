import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { ApplicationsSkeleton } from "@/components/applications-list";
import { ApplicationsManager } from "@/components/applications-manager";
import { getDeveloperApplications } from "@/lib/data";
import { requireDeveloperSession } from "@/lib/session";

export default async function DeveloperPage() {
  const session = await requireDeveloperSession();

  return (
    <AccountDashboard page="/account/developer" session={session}>
      <Suspense fallback={<ApplicationsSkeleton developer />}>
        <DeveloperApplications />
      </Suspense>
    </AccountDashboard>
  );
}

async function DeveloperApplications() {
  const applications = await getDeveloperApplications();
  return <ApplicationsManager applications={applications} developer />;
}
