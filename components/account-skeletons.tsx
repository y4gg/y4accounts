import { SessionManagementLayout, SessionRowLayout } from "@/components/account-session-layout";
import { Section, SectionHeader, SettingRow } from "@/components/ui/section";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import type { SocialProvider } from "@/lib/social-auth";
import { usernameHelp } from "@/lib/usernames";

export function ProfileSettingsSkeleton() {
  return (
    <Section>
      <SectionHeader title="Profile" />
      <div aria-hidden="true" className="segments">
        <div className="grid gap-5 py-5!">
          <div className="grid items-start gap-5 @xl/page:grid-cols-2 @xl/page:gap-4">
            <div className="grid gap-2">
              <p className="text-sm leading-snug font-medium">Full name</p>
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
            <div className="grid gap-2">
              <p className="text-sm leading-snug font-medium">Username</p>
              <Skeleton className="h-12 w-full rounded-md" />
              <p className="text-sm text-muted-foreground">{usernameHelp}</p>
            </div>
          </div>
          <Skeleton className="h-11 w-36 rounded-full" />
        </div>
      </div>
    </Section>
  );
}

export function AccountSecuritySkeleton({ providers, twoFactorEnabled }: {
  providers: SocialProvider[];
  twoFactorEnabled: boolean;
}) {
  return (
    <>
      <Section>
        <SectionHeader title="Security" />
        <div className="segments">
          <SettingRow title="Password" detail={<DetailSkeleton className="w-52" />}>
            <Skeleton className="h-11 w-42 rounded-full" />
          </SettingRow>
          <SettingRow title="Two-factor authentication" detail={<DetailSkeleton className={twoFactorEnabled ? "w-36" : "w-8"} />}>
            <Skeleton className="h-11 w-22 rounded-full" />
          </SettingRow>
        </div>
      </Section>
      <Section>
        <SectionHeader
          title="Passkeys"
          description="Sign in with your fingerprint, face, or screen lock."
          action={<Skeleton className="h-11 w-32 rounded-full" />}
        />
        <PasskeyListSkeleton />
      </Section>
      {providers.length ? (
        <Section>
          <SectionHeader title="Connected accounts" description="Sign in to y4 with any account you connect." />
          <ul aria-hidden="true" className="segments">
            {providers.map((provider) => (
              <li key={provider} className="flex items-center justify-between gap-3 py-3!">
                <div className="flex min-w-0 items-center gap-3">
                  <Skeleton className="size-4" />
                  <Skeleton className="h-4 w-16 shrink" />
                </div>
                <Skeleton className="h-11 w-30 rounded-full" />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}

export function AccountSessionsSkeleton() {
  return (
    <Section className="@container/sessions">
      <SectionHeader title="Active sessions" action={<Skeleton className="h-11 w-40 rounded-full" />} />
      <ul className="segments">
        <SessionRowSkeleton />
        <SessionRowSkeleton />
      </ul>
    </Section>
  );
}

export function DeleteAccountSkeleton() {
  return <Skeleton className="h-11 w-36 rounded-full" />;
}

export function SessionManagementSkeleton({ recentHours }: { recentHours: number }) {
  return (
    <>
      <LoadingStatus>Loading sessions…</LoadingStatus>
      <SessionManagementLayout
        recentHours={recentHours}
        rows={(
          <>
            <SessionRowSkeleton showActivity />
            <SessionRowSkeleton showActivity />
            <SessionRowSkeleton showActivity />
          </>
        )}
        action={<Skeleton className="h-11 w-48 rounded-full" />}
      />
    </>
  );
}

/** Matches one passkey row, which is as tall as its small button plus the segment padding. */
export function PasskeyListSkeleton() {
  return (
    <div aria-hidden="true" className="segments">
      <div className="flex min-h-17 items-center"><Skeleton className="h-4 w-28" /></div>
    </div>
  );
}

function DetailSkeleton({ className }: { className: string }) {
  return <span className="grid h-lh items-center"><Skeleton className={`h-3 ${className}`} /></span>;
}

function SessionRowSkeleton({ showActivity = false }: { showActivity?: boolean }) {
  return (
    <SessionRowLayout
      icon={<Skeleton className="size-11 rounded-full" />}
      action={showActivity ? <Skeleton className="h-11 w-24 rounded-full" /> : null}
    >
      <span className="grid h-lh items-center"><Skeleton className="h-4 w-32" /></span>
      <div className="text-sm"><DetailSkeleton className="w-40" /></div>
      {showActivity ? <div className="text-sm"><DetailSkeleton className="w-52" /></div> : null}
    </SessionRowLayout>
  );
}
