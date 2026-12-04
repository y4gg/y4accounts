import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import type { SocialProvider } from "@/lib/social-auth";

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
        <LoadingStatus>Loading sign-in methods…</LoadingStatus>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
          <p className="font-semibold">Password</p>
          <Skeleton className="h-11 w-32 rounded-xl" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
          <div className="space-y-1">
            <p className="font-semibold">Two-factor authentication</p>
            {twoFactorEnabled ? <Skeleton className="my-1 h-3.5 w-32" /> : null}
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
          <Skeleton className="my-1 h-3.5 w-25" />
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
        <LoadingStatus>Loading active sessions…</LoadingStatus>
        <div className="flex min-h-12 items-start gap-3">
          <Skeleton className="size-8 rounded-md" />
          <div className="grid min-w-0 flex-1 gap-2 py-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-29 shrink" />
              <Skeleton className="h-5 w-12" />
            </div>
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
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
