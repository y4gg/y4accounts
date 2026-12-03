import { Suspense } from "react";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { ApplicationsManager } from "@/components/applications-manager";
import { LoadingCard } from "@/components/loading-card";
import { getApplications } from "@/lib/data";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={(
      <>
        <AdminPageHeading title="Applications" />
        <LoadingCard message="Loading applications…" />
      </>
    )}>
      <Applications />
    </Suspense>
  );
}

async function Applications() {
  const applications = await getApplications();
  return <ApplicationsManager applications={applications} />;
}
