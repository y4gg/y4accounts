import { ApplicationsManager } from "@/components/applications-manager";
import { OverviewStats } from "@/components/overview-stats";
import { getApplications } from "@/lib/data";

export default async function AdminPage() {
  const applications = await getApplications();

  return (
    <>
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="text-sm text-muted-foreground">See what’s happening across your identity layer.</p>
      </header>
      <OverviewStats applicationCount={applications?.length ?? null} />
      <ApplicationsManager applications={applications} compact />
    </>
  );
}
