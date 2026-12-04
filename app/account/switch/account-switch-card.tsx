import { UserPlus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

export const accountRowClassName = "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left sm:px-6";
export const accountIdentityClassName = "grid min-w-0 gap-0.5 wrap-anywhere leading-snug";

export function AccountSwitchCard({ children }: { children: ReactNode }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="py-4">
        <CardDescription>Choose an account signed in on this browser.</CardDescription>
      </CardHeader>
      <div className="border-t">{children}</div>
      <CardFooter className="border-t py-4 [.border-t]:pt-4">
        <Button asChild variant="outline">
          <Link href="/login?switch=true" prefetch={false}>
            <UserPlus aria-hidden="true" />
            Sign in to another account
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export function AccountSwitchListSkeleton() {
  return (
    <>
      <LoadingStatus>Loading accounts…</LoadingStatus>
      <ul aria-hidden="true" className="divide-y">
        {["h-6 w-13", "size-4"].map((indicator) => (
          <li key={indicator} className={accountRowClassName}>
            <Skeleton className="size-10" />
            <div className={accountIdentityClassName}>
              <span className="grid h-lh items-center"><Skeleton className="h-4 w-28" /></span>
              <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-24" /></span>
              <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-44" /></span>
            </div>
            <Skeleton className={indicator} />
          </li>
        ))}
      </ul>
    </>
  );
}
