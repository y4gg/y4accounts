import { Suspense } from "react";

import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

type OverviewStatsProps = {
  userCount: Promise<number | null>;
  activeSessionCount: Promise<number | null>;
  applicationCount: Promise<number | null>;
};

export function OverviewStats({ userCount, activeSessionCount, applicationCount }: OverviewStatsProps) {
  const metrics = [
    { label: "Total users", value: userCount },
    { label: "Active sessions", value: activeSessionCount },
    { label: "Applications", value: applicationCount },
  ];

  return (
    <section aria-label="Overview metrics">
      <dl className="grid gap-x-12 gap-y-3 @xl/page:flex">
        {metrics.map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 @xl/page:flex-row-reverse @xl/page:justify-end">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-heading text-2xl leading-tight font-extrabold tabular-nums">
              <Suspense fallback={(
                <span className="flex h-lh items-center">
                  <LoadingStatus>{`Loading count of ${label.toLowerCase()}…`}</LoadingStatus>
                  <Skeleton className="h-5 w-8" />
                </span>
              )}>
                <MetricValue value={value} />
              </Suspense>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

async function MetricValue({ value }: { value: Promise<number | null> }) {
  const count = await value;
  if (count === null) return <span className="text-base font-medium text-muted-foreground">Unavailable</span>;
  return count.toLocaleString("en-US");
}
