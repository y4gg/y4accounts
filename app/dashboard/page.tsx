import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ApplicationsManager } from "@/components/applications-manager";
import { AppShell } from "@/components/app-shell";
import { OverviewStats } from "@/components/overview-stats";
import { Button } from "@/components/ui/button";
import { getApplications } from "@/lib/data";

export default async function DashboardPage() {
  const applications = await getApplications();
  return (
    <AppShell active="overview" section="Overview" name="Alex Kim">
      <div className="content">
        <div className="page-intro"><div><p className="eyebrow">Monday, November 24, 2025</p><h1>Good morning, Alex.</h1><p>Here is what is happening across your identity layer.</p></div><Button asChild variant="secondary"><Link href="/admin">Open admin dashboard <ArrowUpRight size={15} /></Link></Button></div>
        <OverviewStats applicationCount={applications.length} />
        <ApplicationsManager applications={applications} compact />
      </div>
    </AppShell>
  );
}
