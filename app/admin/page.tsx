import { Suspense } from "react";

import { PageHeading } from "@/components/page-layout";
import { ApplicationsSkeleton } from "@/components/applications-list";
import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { getApplications, getOverviewCounts } from "@/lib/data";

export default function AdminPage() {
  const applications = getApplications();
  const counts = getOverviewCounts();

  return (
    <>
      <PageHeading title="Overview" />
      <OverviewStats
        userCount={counts.then((data) => data?.userCount ?? null)}
        activeSessionCount={counts.then((data) => data?.activeSessionCount ?? null)}
        applicationCount={applications.then((data) => data?.length ?? null)}
      />
      <Suspense fallback={<ApplicationsSkeleton compact />}>
        {applications.then((data) => <ApplicationsManager applications={data} compact />)}
      </Suspense>
    </>
  );
}
