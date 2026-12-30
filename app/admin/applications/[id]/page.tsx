import { notFound } from "next/navigation";

import { AdminApplicationSettings } from "@/components/admin-application-settings";
import { PageHeading } from "@/components/page-layout";
import { Badge } from "@/components/ui/badge";
import { getApplication } from "@/lib/data";

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const application = await getApplication(id);
  if (!application) notFound();

  return (
    <>
      <PageHeading title={application.name ?? "Unnamed application"} back={{ href: "/admin/applications", label: "Applications" }}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {application.metadata?.description ? (
            <p className="max-w-[65ch] min-w-0 wrap-anywhere text-muted-foreground">{application.metadata.description}</p>
          ) : null}
          {application.disabled ? <Badge variant="outline">Inactive</Badge> : null}
          {application.restricted ? <Badge variant="outline">Restricted</Badge> : null}
        </div>
      </PageHeading>
      <AdminApplicationSettings key={application.id} application={application} />
    </>
  );
}
