import Link from "next/link";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { Button } from "@/components/ui/button";
import { getApplications, getOverviewCounts } from "@/lib/data";

export default async function AdminPage() {
  const [applications, counts] = await Promise.all([getApplications(), getOverviewCounts()]);

  return (
    <>
      <AdminPageHeading
        title="Admin dashboard"
        action={<Button asChild variant="outline" className="h-10"><Link href="/admin/users">Manage users</Link></Button>}
      />
      <OverviewStats
        userCount={counts?.userCount ?? null}
        activeSessionCount={counts?.activeSessionCount ?? null}
        applicationCount={applications?.length ?? null}
      />
      <ApplicationsManager applications={applications} compact />
    </>
  );
}
