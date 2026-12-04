import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { userAgentFromString } from "next/server";
import { Suspense } from "react";

import { AccountSecurity, DeleteAccount } from "@/components/account-security";
import { AccountSessions } from "@/components/account-sessions";
import { AccountSidebar } from "@/components/account-sidebar";
import { AccountSecuritySkeleton, AccountSessionsSkeleton } from "@/components/account-skeletons";
import { AuthErrorScreen } from "@/components/auth-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { enabledSocialProviders, hasAdminRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { account, session as sessionTable } from "@/lib/db/schema";
import { socialAuthError, socialAuthSetupError } from "@/lib/social-auth";
import { requireSession } from "@/lib/session";

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string | string[]; provider?: string | string[] }>;
}) {
  const [session, { error, provider }] = await Promise.all([requireSession(), searchParams]);
  const setupError = socialAuthSetupError(error, provider);
  if (setupError) return <AuthErrorScreen {...setupError} returnTo="/account" />;

  const signInMethods = getSignInMethods(session.user.id);
  const isAdmin = hasAdminRole(session.user.role);

  return (
    <SidebarProvider>
      <AccountSidebar isAdmin={isAdmin} />
      <div className="min-h-svh min-w-0 flex-1">
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
          <header className="flex min-h-11 items-center justify-between gap-3">
            <h1 className="gym-page-title">Account settings</h1>
            <SidebarTrigger className="size-11 md:hidden" aria-label="Open account navigation" />
          </header>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-5">
              <ProfileSettings
                initialName={session.user.name}
                initialEmail={session.user.email}
                emailVerified={session.user.emailVerified}
                profileLocked={!!session.user.profileLocked}
              />
              <Suspense fallback={<AccountSecuritySkeleton providers={enabledSocialProviders} twoFactorEnabled={!!session.user.twoFactorEnabled} />}>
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
            </div>
            <div className="grid min-w-0 gap-5">
              <Suspense fallback={<AccountSessionsSkeleton />}>
                <ActiveSessions userId={session.user.id} currentSessionId={session.session.id} />
              </Suspense>
              <Card>
                <CardHeader>
                  <CardTitle><h2>Delete account</h2></CardTitle>
                  <CardDescription>Delete your identity and all account data.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Suspense fallback={(
                    <>
                      <LoadingStatus>Loading account options…</LoadingStatus>
                      <Skeleton className="h-11 w-30 rounded-xl" />
                    </>
                  )}>
                    {signInMethods.then(({ hasPassword }) => <DeleteAccount hasPassword={hasPassword} />)}
                  </Suspense>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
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
  const activeSessions = await db.select({ id: sessionTable.id, userAgent: sessionTable.userAgent, createdAt: sessionTable.createdAt })
    .from(sessionTable)
    .where(and(eq(sessionTable.userId, userId), gt(sessionTable.expiresAt, new Date())))
    .orderBy(desc(sessionTable.createdAt));

  const sessions = activeSessions.map((entry) => {
    const { browser, os, device } = userAgentFromString(entry.userAgent ?? "");
    return {
      id: entry.id,
      current: entry.id === currentSessionId,
      device: [browser.name, os.name].filter(Boolean).join(" on ") || "Unknown device",
      mobile: device.type === "mobile" || device.type === "tablet",
      signedInAt: entry.createdAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" }),
    };
  });

  return <AccountSessions sessions={sessions} />;
}
