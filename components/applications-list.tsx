import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PageHeading } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

export const applicationRowClassName = "grid grid-cols-1 gap-3 py-6";
export const applicationMetadataClassName = "grid grid-cols-1 gap-x-8 gap-y-3 wrap-anywhere ps-13 text-sm @md/applications:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

export function ApplicationsList({ compact, developerAction, children }: {
  compact?: boolean;
  developerAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="@container/applications">
      {compact || developerAction ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-input pb-4">
          <h2 className="text-xl leading-tight font-bold tracking-tight">{compact ? "Applications" : "OAuth clients"}</h2>
          {compact ? (
            <Button asChild variant="outline">
              <Link href="/admin/applications">Manage applications</Link>
            </Button>
          ) : developerAction}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function ApplicationsSkeleton({ compact, developer }: { compact?: boolean; developer?: boolean }) {
  const actionSkeleton = <Skeleton className="h-11 w-40 rounded-md" />;

  return (
    <>
      {!compact && !developer ? <PageHeading title="Applications" action={actionSkeleton} /> : null}
      <ApplicationsList compact={compact} developerAction={developer ? actionSkeleton : undefined}>
        <LoadingStatus>{developer ? "Loading clients…" : "Loading applications…"}</LoadingStatus>
        <ul aria-hidden="true" className="divide-y">
          {["w-28", "w-36"].map((width) => (
            <li key={width} className={applicationRowClassName}>
              <div className="flex items-start gap-3">
                <Skeleton className="size-10 rounded-md" />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                  <div className="flex h-6 items-center gap-2">
                    <Skeleton className={`h-4 shrink ${width}`} />
                  </div>
                  <Skeleton className="my-1 h-3 w-56" />
                </div>
                {!developer ? (
                  <div className="grid size-11 shrink-0 place-items-center">
                    <MoreHorizontal className="size-4 text-muted-foreground/50" />
                  </div>
                ) : null}
              </div>
              <dl className={applicationMetadataClassName}>
                <div className="space-y-0.5">
                  <dt className="font-semibold text-muted-foreground">Client ID</dt>
                  <dd className="flex h-5 items-center"><Skeleton className="h-3 w-44" /></dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="font-semibold text-muted-foreground">Created</dt>
                  <dd className="flex h-5 items-center"><Skeleton className="h-3 w-20" /></dd>
                </div>
                {!compact ? (
                  <div className="col-span-full space-y-0.5">
                    <dt className="font-semibold text-muted-foreground">Callback URLs</dt>
                    <dd className="flex h-5 items-center"><Skeleton className="h-3 w-56" /></dd>
                  </div>
                ) : null}
              </dl>
            </li>
          ))}
        </ul>
      </ApplicationsList>
    </>
  );
}
