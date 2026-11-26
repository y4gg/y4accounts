import { AppShell } from "@/components/app-shell";
import { ApplicationsManager } from "@/components/applications-manager";
import { getApplications } from "@/lib/data";

export default async function AdminPage() {
  const applications = await getApplications();

  return (
    <AppShell active="admin" isAdmin>
      <ApplicationsManager applications={applications} />
    </AppShell>
  );
}
