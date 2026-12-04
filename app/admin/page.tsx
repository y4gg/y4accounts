import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { ApplicationsSkeleton } from "@/components/applications-list";
import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { Button } from "@/components/ui/button";
import { getApplications, getOverviewCounts } from "@/lib/data";

export default function AdminPage() {
  const applications = getApplications();
  const counts = getOverviewCounts();

  return (
    <>
      <AdminPageHeading
        title="Admin dashboard"
        action={<Button asChild variant="outline" className="h-10"><Link href="/admin/users">Manage users</Link></Button>}
      />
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
