import { ApplicationsManager } from "@/components/applications-manager";
import { AppShell } from "@/components/app-shell";
import { OverviewStats } from "@/components/overview-stats";
import { getApplications } from "@/lib/data";

export default async function DashboardPage() {
  const applications = await getApplications();

  return (
    <AppShell active="overview" isAdmin>
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">See what’s happening across your identity layer.</p>
      </header>
      <OverviewStats applicationCount={applications?.length ?? null} />
      <ApplicationsManager applications={applications} compact />
    </AppShell>
  );
}
