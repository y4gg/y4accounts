import Link from "next/link";

import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { Button } from "@/components/ui/button";
import { getApplications, getOverviewCounts } from "@/lib/data";

export default async function AdminPage() {
  const [applications, counts] = await Promise.all([getApplications(), getOverviewCounts()]);

  return (
    <>
      <header className="gym-panel gym-hero grid gap-2">
        <h1 className="gym-page-title">Admin dashboard</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-base text-muted-foreground">Manage Y4 Accounts users and connected applications.</p>
          <Button asChild variant="outline" className="h-10 px-4"><Link href="/admin/users">Manage users</Link></Button>
        </div>
      </header>
      <OverviewStats
        userCount={counts?.userCount ?? null}
        activeSessionCount={counts?.activeSessionCount ?? null}
        applicationCount={applications?.length ?? null}
      />
      <ApplicationsManager applications={applications} compact />
    </>
  );
}
