import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminApplicationSettings } from "@/components/admin-application-settings";
import { AdminPageHeading } from "@/components/admin-page-heading";
import { Badge } from "@/components/ui/badge";
import { getApplication } from "@/lib/data";

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const application = await getApplication(id);
  if (!application) notFound();

  return (
    <>
      <div className="grid gap-1">
        <Link href="/admin/applications" className="gym-focus flex min-h-8 w-fit items-center gap-1 rounded-md pr-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" /> Applications
        </Link>
        <AdminPageHeading title={application.name ?? "Unnamed application"}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="min-w-0 wrap-anywhere text-muted-foreground">{application.clientId}</p>
            <Badge variant={application.disabled ? "outline" : "secondary"}>{application.disabled ? "Inactive" : "Active"}</Badge>
            {application.restricted ? <Badge variant="outline">Restricted</Badge> : null}
          </div>
        </AdminPageHeading>
      </div>
      <AdminApplicationSettings key={application.id} application={application} />
    </>
  );
}
