import { SessionManagementCard, SessionRowLayout } from "@/components/account-session-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import type { SocialProvider } from "@/lib/social-auth";
import { usernameHelp } from "@/lib/usernames";
import { cn } from "@/lib/utils";

export function ProfileSettingsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Profile details</h2></CardTitle>
      </CardHeader>
      <CardContent aria-hidden="true" className="space-y-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10" />
          <div className="grid min-w-0 flex-1 auto-rows-[1lh] items-center">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-44" />
          </div>
        </div>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <p className="leading-snug font-semibold">Full name</p>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="grid gap-2">
            <p className="leading-snug font-semibold">Username</p>
            <Skeleton className="h-11 w-full rounded-xl" />
            <p className="text-sm text-muted-foreground">{usernameHelp}</p>
          </div>
          <Skeleton className="h-11 w-29 rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

export function AccountSecuritySkeleton({ providers, twoFactorEnabled }: {
  providers: SocialProvider[];
  twoFactorEnabled: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Security</h2></CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
          <p className="font-semibold">Password</p>
          <Skeleton className="h-11 w-32 rounded-xl" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
          <div className="space-y-1">
            <p className="font-semibold">Two-factor authentication</p>
            {twoFactorEnabled ? (
              <div className="grid h-lh items-center text-sm">
                <Skeleton className="h-3.5 w-32" />
              </div>
            ) : null}
          </div>
          <Skeleton className="h-11 w-18 rounded-xl" />
        </div>
        {providers.length ? (
          <div className="grid gap-3 py-4">
            <p className="font-semibold">Sign-in providers</p>
            <ul aria-hidden="true" className="divide-y rounded-md border">
              {providers.map((provider) => (
                <li key={provider} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Skeleton className="size-5 rounded-sm" />
                    <Skeleton className="h-3.5 w-13 shrink" />
                  </div>
                  <Skeleton className="h-11 w-26 rounded-xl" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="grid gap-3 pt-4">
          <div className="flex items-center justify-between gap-4">
            <p className="font-semibold">Passkeys</p>
            <Skeleton className="h-11 w-26 rounded-xl" />
          </div>
          <div className="grid h-lh items-center text-sm">
            <Skeleton className="h-3.5 w-25" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AccountSessionsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Active sessions</h2></CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          <SessionRowSkeleton status="current" />
          <SessionRowSkeleton />
        </ul>
        <div className="grid gap-1 border-t pt-2">
          {["w-26", "w-13"].map((width) => (
            <div key={width} className="flex h-11 items-center gap-3 px-3">
              <Skeleton className="size-4 rounded-sm" />
              <Skeleton className={`h-3.5 shrink ${width}`} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function DeleteAccountSkeleton() {
  return <Skeleton className="h-11 w-31 rounded-xl" />;
}

export function SessionManagementSkeleton({ recentHours }: { recentHours: number }) {
  return (
    <>
      <LoadingStatus>Loading sessions…</LoadingStatus>
      <SessionManagementCard
        recentHours={recentHours}
        rows={(
          <>
            <SessionRowSkeleton showActivity status="current" />
            <SessionRowSkeleton showActivity status="active" />
            <SessionRowSkeleton showActivity />
          </>
        )}
        footer={<Skeleton className="h-11 w-42 rounded-xl" />}
      />
    </>
  );
}

function SessionRowSkeleton({ showActivity = false, status }: {
  showActivity?: boolean;
  status?: "current" | "active";
}) {
  const isCurrent = status === "current";

  return (
    <SessionRowLayout
      icon={<Skeleton className="size-8 rounded-md" />}
      action={showActivity ? <Skeleton className={cn("h-11 rounded-xl", isCurrent ? "w-26" : "w-20")} /> : null}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="grid h-lh items-center"><Skeleton className="h-4 w-29" /></span>
        {status ? <Skeleton className={cn("h-6", isCurrent ? "w-13" : "w-11")} /> : null}
      </div>
      <p className="text-sm">
        <Skeleton className="inline-block h-3 w-12 align-middle" />{" "}
        <Skeleton className={cn("inline-block h-3 align-middle", showActivity ? "w-36.5" : "w-20")} />
      </p>
      {showActivity ? (
        <p className="text-sm">
          <Skeleton className="inline-block h-3 w-30 align-middle" />{" "}
          <Skeleton className="inline-block h-3 w-36.5 align-middle" />
        </p>
      ) : null}
    </SessionRowLayout>
  );
}
