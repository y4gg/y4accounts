import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PageHeading } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

export const overviewApplicationLimit = 4;

// The full list has no maximum, so its skeleton renders enough rows to fill a tall screen.
const fullListSkeletonRows = 12;
const developerSkeletonRows = 2;

const skeletonNameWidths = ["w-28", "w-36", "w-24", "w-32"];

export const applicationMetadataClassName = "mt-4 grid grid-cols-1 gap-x-8 gap-y-3 wrap-anywhere text-sm sm:ps-16 @md/applications:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

export function ApplicationsList({ compact, developerAction, children }: {
  compact?: boolean;
  developerAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section className="@container/applications">
      {compact ? (
        <SectionHeader title="Applications" action={(
          <Button asChild variant="outline"><Link href="/admin/applications">Manage applications</Link></Button>
        )} />
      ) : developerAction ? <SectionHeader title="OAuth clients" action={developerAction} /> : null}
      {children}
    </Section>
  );
}

export function ApplicationsSkeleton({ compact, developer }: { compact?: boolean; developer?: boolean }) {
  const rowCount = compact ? overviewApplicationLimit : developer ? developerSkeletonRows : fullListSkeletonRows;
  const actionSkeleton = <Skeleton className="h-11 w-44 rounded-full" />;

  return (
    <>
      {!compact && !developer ? <PageHeading title="Applications" action={actionSkeleton} /> : null}
      <ApplicationsList compact={compact} developerAction={developer ? actionSkeleton : undefined}>
        <LoadingStatus>{developer ? "Loading clients…" : "Loading applications…"}</LoadingStatus>
        <ul aria-hidden="true" className="segments max-h-svh overflow-hidden">
          {Array.from({ length: rowCount }, (_, index) => (
            <li key={index}>
              <div className="flex items-center gap-4">
                <Skeleton className="size-12 rounded-md" />
                <div className="min-w-0 flex-1">
                  <span className="grid h-lh items-center"><Skeleton className={`h-4 ${skeletonNameWidths[index % skeletonNameWidths.length]}`} /></span>
                  <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-56" /></span>
                </div>
                {!developer ? (
                  <div className="grid size-11 shrink-0 place-items-center">
                    <MoreHorizontal className="size-4 text-muted-foreground/50" />
                  </div>
                ) : null}
              </div>
              {!compact ? (
                <dl className={applicationMetadataClassName}>
                  {[["Client ID", "w-44"], ["Created", "w-20"], ["Callback URLs", "w-56"]].map(([label, valueWidth]) => (
                    <div key={label} className="last:col-span-full">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="grid h-lh items-center"><Skeleton className={`h-3 ${valueWidth}`} /></dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          ))}
        </ul>
      </ApplicationsList>
    </>
  );
}
