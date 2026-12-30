import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type OverviewStatsProps = {
  userCount: Promise<number | null>;
  activeSessionCount: Promise<number | null>;
  applicationCount: Promise<number | null>;
};

const tileClassName = "relative grid content-between min-h-32 gap-4 rounded-sm bg-brand-accent p-4 text-brand first:rounded-l-xl last:rounded-r-xl @lg/page:min-h-44 @lg/page:p-5";

export function OverviewStats({ userCount, activeSessionCount, applicationCount }: OverviewStatsProps) {
  const metrics = [
    { label: "Total users", value: userCount, href: "/admin/users" },
    { label: "Applications", value: applicationCount, href: "/admin/applications" },
    { label: "Active sessions", value: activeSessionCount },
  ];

  return (
    <section aria-label="Overview metrics" className="grid grid-cols-3 gap-[3px]">
      {metrics.map(({ label, value, href }) => {
        const content = (
          <>
            <span className="text-sm leading-snug font-medium @lg/page:text-base">{label}</span>
            <span className="text-4xl leading-none @lg/page:text-5xl font-semibold tracking-[-0.04em] tabular-nums">
              <Suspense fallback={(
                <span className="flex h-[1em] items-center">
                  <LoadingStatus>{`Loading count of ${label.toLowerCase()}…`}</LoadingStatus>
                  <Skeleton className="h-9 w-12 bg-brand/20" />
                </span>
              )}>
                <MetricValue value={value} />
              </Suspense>
            </span>
          </>
        );
        return href ? (
          <Link key={label} href={href} className={cn(tileClassName, "focus-ring transition-colors hover:bg-brand-accent-hover")}>
            {content}
            <ArrowUpRight className="absolute top-5 right-5 hidden size-5 @lg/page:block" aria-hidden="true" />
          </Link>
        ) : <div key={label} className={tileClassName}>{content}</div>;
      })}
    </section>
  );
}

async function MetricValue({ value }: { value: Promise<number | null> }) {
  const count = await value;
  if (count === null) return <span className="text-base font-medium tracking-normal">Unavailable</span>;
  return count.toLocaleString("en-US");
}
