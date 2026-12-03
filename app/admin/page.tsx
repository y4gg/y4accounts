import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { ApplicationsManager } from "@/components/applications-manager";
import { LoadingCard } from "@/components/loading-card";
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
      <Suspense fallback={<LoadingCard title="Your applications" message="Loading applications…" />}>
        {applications.then((data) => <ApplicationsManager applications={data} compact />)}
      </Suspense>
    </>
  );
}
