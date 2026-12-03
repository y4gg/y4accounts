import { Activity, ArrowUpRight, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

type OverviewStatsProps = {
  userCount: number | null;
  activeSessionCount: number | null;
  applicationCount: number | null;
};

export function OverviewStats({ userCount, activeSessionCount, applicationCount }: OverviewStatsProps) {
  const metrics = [
    { label: "Total users", value: userCount, icon: Users },
    { label: "Active sessions", value: activeSessionCount, icon: Activity },
    { label: "Applications", value: applicationCount, icon: ArrowUpRight },
  ];

  return (
    <section aria-label="Overview metrics" className="grid gap-3 @xl/admin:grid-cols-3 @xl/admin:gap-4">
      {metrics.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="gap-2 py-4">
          <CardHeader className="flex items-start justify-between gap-2">
            <CardDescription className="text-sm font-semibold text-foreground">{label}</CardDescription>
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="wrap-anywhere text-3xl leading-tight font-semibold tracking-tight tabular-nums">{value?.toLocaleString("en-US") ?? "—"}</p>
            {value === null ? <p className="mt-1 text-sm text-muted-foreground">Unavailable</p> : null}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
