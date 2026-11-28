import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { getApplications, getOverviewCounts } from "@/lib/data";

export default async function AdminPage() {
  const [applications, counts] = await Promise.all([getApplications(), getOverviewCounts()]);

  return (
    <>
      <header className="gym-panel gym-hero grid gap-2">
        <h1 className="gym-page-title">Admin dashboard</h1>
        <p className="max-w-xl text-base text-muted-foreground">See what’s happening across your identity layer.</p>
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
