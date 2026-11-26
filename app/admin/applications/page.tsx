import { ApplicationsManager } from "@/components/applications-manager";
import { getApplications } from "@/lib/data";

export default async function ApplicationsPage() {
  const applications = await getApplications();
  return <ApplicationsManager applications={applications} />;
}
