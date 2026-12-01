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
    <section aria-label="Overview metrics" className="grid grid-cols-3 gap-2 sm:gap-4">
      {metrics.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="gap-2 py-3 sm:py-4">
          <CardHeader className="flex items-center justify-between gap-2 px-3 min-[360px]:px-4 sm:px-5">
            <CardDescription className="text-xs font-medium text-foreground min-[360px]:text-sm">{label}</CardDescription>
            <Icon aria-hidden="true" className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
          </CardHeader>
          <CardContent className="px-3 min-[360px]:px-4 sm:px-5">
            <p className="wrap-anywhere text-2xl font-semibold tracking-tight tabular-nums">{value?.toLocaleString("en-US") ?? "—"}</p>
            {value === null ? <p className="mt-1 text-xs text-muted-foreground">Unavailable</p> : null}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
