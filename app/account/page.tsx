import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { userAgentFromString } from "next/server";

import { AccountSidebar } from "@/components/account-sidebar";
import { AuthErrorScreen } from "@/components/auth-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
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

  const [activeSessions, signInMethods] = await Promise.all([
    db.select({ id: sessionTable.id, userAgent: sessionTable.userAgent, createdAt: sessionTable.createdAt })
      .from(sessionTable)
      .where(and(eq(sessionTable.userId, session.user.id), gt(sessionTable.expiresAt, new Date())))
      .orderBy(desc(sessionTable.createdAt)),
    db.select({ providerId: account.providerId, hasPassword: isNotNull(account.password).mapWith(Boolean) })
      .from(account).where(eq(account.userId, session.user.id)),
  ]);

  const sessions = activeSessions.map((entry) => {
    const { browser, os, device } = userAgentFromString(entry.userAgent ?? "");
    return {
      id: entry.id,
      current: entry.id === session.session.id,
      device: [browser.name, os.name].filter(Boolean).join(" on ") || "Unknown device",
      mobile: device.type === "mobile" || device.type === "tablet",
      signedInAt: entry.createdAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" }),
    };
  });

  const isAdmin = hasAdminRole(session.user.role);

  return (
    <SidebarProvider>
      <AccountSidebar isAdmin={isAdmin} />
      <div className="min-h-svh min-w-0 flex-1">
        <main className="y4-account-main mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 md:py-10">
          <header className="flex min-h-11 items-center justify-between gap-3">
            <h1 className="gym-page-title">Account settings</h1>
            <SidebarTrigger className="size-11 md:hidden" aria-label="Open account navigation" />
          </header>
          <ProfileSettings
            initialName={session.user.name}
            initialEmail={session.user.email}
            emailVerified={session.user.emailVerified}
            profileLocked={!!session.user.profileLocked}
            hasPassword={signInMethods.some((method) => method.providerId === "credential" && method.hasPassword)}
            providers={enabledSocialProviders.map((id) => ({ id, connected: signInMethods.some((method) => method.providerId === id) }))}
            providerError={socialAuthError(error, "connect")}
            twoFactorEnabled={!!session.user.twoFactorEnabled}
            twoFactorRequired={!!session.user.twoFactorRequired}
            sessions={sessions}
          />
        </main>
      </div>
    </SidebarProvider>
  );
}
