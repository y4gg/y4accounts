import { eq, isNotNull } from "drizzle-orm";
import { Suspense } from "react";

import { AccountDashboard } from "@/components/account-dashboard";
import { AccountSecurity, DeleteAccount } from "@/components/account-security";
import { ActiveSessionSummary } from "@/components/account-sessions";
import { AccountSecuritySkeleton, AccountSessionsSkeleton, DeleteAccountSkeleton } from "@/components/account-skeletons";
import { AuthErrorScreen } from "@/components/auth-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { LoadingStatus } from "@/components/ui/skeleton";
import { getAccountSessions } from "@/lib/account-sessions";
import { enabledSocialProviders } from "@/lib/auth";
import { db } from "@/lib/db";
import { account } from "@/lib/db/schema";
import { socialAuthError, socialAuthSetupError } from "@/lib/social-auth";
import { requireSession } from "@/lib/session";

import { AccountSettingsLayout } from "./settings-layout";

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string | string[]; provider?: string | string[] }>;
}) {
  const [session, { error, provider }] = await Promise.all([requireSession(), searchParams]);
  const setupError = socialAuthSetupError(error, provider);
  if (setupError) return <AuthErrorScreen {...setupError} returnTo="/account" />;

  const signInMethods = getSignInMethods(session.user.id);

  return (
    <AccountDashboard page="/account" session={session}>
      <AccountSettingsLayout
        profile={
          <ProfileSettings
            initialName={session.user.name}
            initialUsername={session.user.username ?? ""}
            initialEmail={session.user.email}
            emailVerified={session.user.emailVerified}
            profileLocked={!!session.user.profileLocked}
            usernameLocked={!!session.user.usernameLocked}
          />
        }
        security={
          <Suspense fallback={(
            <>
              <LoadingStatus>Loading sign-in methods…</LoadingStatus>
              <AccountSecuritySkeleton providers={enabledSocialProviders} twoFactorEnabled={!!session.user.twoFactorEnabled} />
            </>
          )}>
            {signInMethods.then(({ hasPassword, providers }) => (
              <AccountSecurity
                hasPassword={hasPassword}
                providers={providers}
                providerError={socialAuthError(error, "connect")}
                twoFactorEnabled={!!session.user.twoFactorEnabled}
                twoFactorRequired={!!session.user.twoFactorRequired}
              />
            ))}
          </Suspense>
        }
        sessions={
          <Suspense fallback={(
            <>
              <LoadingStatus>Loading active sessions…</LoadingStatus>
              <AccountSessionsSkeleton />
            </>
          )}>
            <ActiveSessions userId={session.user.id} currentSessionId={session.session.id} />
          </Suspense>
        }
        deleteAccount={
          <Suspense fallback={(
            <>
              <LoadingStatus>Loading account options…</LoadingStatus>
              <DeleteAccountSkeleton />
            </>
          )}>
            {signInMethods.then(({ hasPassword }) => <DeleteAccount hasPassword={hasPassword} />)}
          </Suspense>
        }
      />
    </AccountDashboard>
  );
}

async function getSignInMethods(userId: string) {
  const methods = await db.select({ providerId: account.providerId, hasPassword: isNotNull(account.password).mapWith(Boolean) })
    .from(account).where(eq(account.userId, userId));

  return {
    hasPassword: methods.some((method) => method.providerId === "credential" && method.hasPassword),
    providers: enabledSocialProviders.map((id) => ({ id, connected: methods.some((method) => method.providerId === id) })),
  };
}

async function ActiveSessions({ userId, currentSessionId }: { userId: string; currentSessionId: string }) {
  const sessions = await getAccountSessions(userId, currentSessionId);
  return <ActiveSessionSummary sessions={sessions.filter(({ current, recent }) => current || recent)} />;
}
