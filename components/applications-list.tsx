import { ChevronRight, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

export const applicationRowClassName = "grid grid-cols-1 gap-3 px-4 py-4 sm:px-6";
export const applicationMetadataClassName = "grid grid-cols-1 gap-3 wrap-anywhere rounded-lg bg-muted px-3 py-3 text-sm @md/applications:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

export function ApplicationsList({ compact, children }: { compact?: boolean; children: ReactNode }) {
  return (
    <Card className="@container/applications gap-0 py-0">
      {compact ? (
        <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b py-4">
          <CardTitle><h2>Your applications</h2></CardTitle>
          <Button asChild variant="secondary" className="h-10 gap-2 px-3">
            <Link href="/admin/applications">
              Manage applications
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
      ) : null}
      {children}
    </Card>
  );
}

export function ApplicationsSkeleton({ compact }: { compact?: boolean }) {
  return (
    <>
      {!compact ? <AdminPageHeading title="Applications" action={<Skeleton className="h-10 w-36 rounded-xl" />} /> : null}
      <ApplicationsList compact={compact}>
        <LoadingStatus>Loading applications…</LoadingStatus>
        <ul aria-hidden="true" className="divide-y">
          {["w-28", "w-36"].map((width) => (
            <li key={width} className={applicationRowClassName}>
              <div className="flex items-start gap-3">
                <Skeleton className="mt-1 size-8 rounded-md" />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                  <div className="flex h-6 items-center gap-2">
                    <Skeleton className={`h-4 shrink ${width}`} />
                    <Skeleton className="h-5 w-11" />
                  </div>
                  <Skeleton className="my-1 h-3 w-56" />
                </div>
                <div className="grid size-11 shrink-0 place-items-center">
                  <MoreHorizontal className="size-4 text-muted-foreground/50" />
                </div>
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
