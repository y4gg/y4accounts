import { AppShell } from "@/components/app-shell";
import { ApplicationsManager } from "@/components/applications-manager";
import { getApplications } from "@/lib/data";

export default async function AdminPage() {
  const applications = await getApplications();
  return (
    <AppShell active="admin" section="Applications" name="Alex Kim">
      <div className="content">
        <div className="page-intro"><div><p className="eyebrow">Developer workspace</p><h1>Applications</h1><p>Connect your products to the Y4 Accounts identity layer.</p></div></div>
        <ApplicationsManager applications={applications} />
      </div>
    </AppShell>
  );
}
