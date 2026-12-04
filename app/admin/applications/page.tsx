import { Suspense } from "react";

import { ApplicationsSkeleton } from "@/components/applications-list";
import { ApplicationsManager } from "@/components/applications-manager";
import { getApplications } from "@/lib/data";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <Applications />
    </Suspense>
  );
}

async function Applications() {
  const applications = await getApplications();
  return <ApplicationsManager applications={applications} />;
}
