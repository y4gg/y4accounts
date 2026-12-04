import { Activity, ArrowUpRight, Users, type LucideIcon } from "lucide-react";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type OverviewStatsProps = {
  userCount: Promise<number | null>;
  activeSessionCount: Promise<number | null>;
  applicationCount: Promise<number | null>;
};

export function OverviewStats({ userCount, activeSessionCount, applicationCount }: OverviewStatsProps) {
  const metrics = [
    { label: "Total users", value: userCount, icon: Users },
    { label: "Active sessions", value: activeSessionCount, icon: Activity },
    { label: "Applications", value: applicationCount, icon: ArrowUpRight },
  ];

  return (
    <section aria-label="Overview metrics" className="grid gap-3 @xl/admin:grid-cols-3 @xl/admin:gap-4">
      {metrics.map((metric) => <OverviewMetric key={metric.label} {...metric} />)}
    </section>
  );
}

const valueClassName = "wrap-anywhere text-3xl leading-tight font-semibold tracking-tight tabular-nums";

function OverviewMetric({ label, value, icon: Icon }: { label: string; value: Promise<number | null>; icon: LucideIcon }) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="flex items-start justify-between gap-2">
        <CardDescription className="text-sm font-semibold text-foreground">{label}</CardDescription>
        <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <Suspense fallback={(
          <div className={cn(valueClassName, "flex min-h-[1.25em] items-center")}>
            <LoadingStatus>{`Loading count of ${label.toLowerCase()}…`}</LoadingStatus>
            <Skeleton className="h-6 w-10 rounded-md" />
          </div>
        )}>
          <MetricValue value={value} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function MetricValue({ value }: { value: Promise<number | null> }) {
  const count = await value;
  return (
    <>
      <p className={valueClassName}>{count?.toLocaleString("en-US") ?? "—"}</p>
      {count === null ? <p className="mt-1 text-sm text-muted-foreground">Unavailable</p> : null}
    </>
  );
}
