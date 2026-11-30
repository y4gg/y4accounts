import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { userAgentFromString } from "next/server";

import { AccountSidebar } from "@/components/account-sidebar";
import { ProfileSettings } from "@/components/profile-settings";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { enabledSocialProviders, hasAdminRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { account, session as sessionTable } from "@/lib/db/schema";
import { socialAuthError } from "@/lib/social-auth";
import { requireSession } from "@/lib/session";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const session = await requireSession();
  const [activeSessions, signInMethods, { error }] = await Promise.all([
    db.select({ id: sessionTable.id, userAgent: sessionTable.userAgent, createdAt: sessionTable.createdAt })
      .from(sessionTable)
      .where(and(eq(sessionTable.userId, session.user.id), gt(sessionTable.expiresAt, new Date())))
      .orderBy(desc(sessionTable.createdAt)),
    db.select({ providerId: account.providerId, hasPassword: isNotNull(account.password).mapWith(Boolean) })
      .from(account).where(eq(account.userId, session.user.id)),
    searchParams,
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
        <main className="y4-account-main mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
          <div className="gym-panel gym-hero grid gap-2">
            <div className="flex items-center justify-between gap-3">
              <h1 className="gym-page-title">Account settings</h1>
              <SidebarTrigger className="size-11 md:hidden" aria-label="Open account navigation" />
            </div>
            <p className="max-w-xl text-base text-muted-foreground">Manage your profile, security, and active sessions.</p>
          </div>
          <ProfileSettings
            initialName={session.user.name}
            initialEmail={session.user.email}
            hasPassword={signInMethods.some((method) => method.providerId === "credential" && method.hasPassword)}
            providers={enabledSocialProviders.map((id) => ({ id, connected: signInMethods.some((method) => method.providerId === id) }))}
            providerError={socialAuthError(error, "connect")}
            twoFactorEnabled={!!session.user.twoFactorEnabled}
            sessions={sessions}
            lastLoginMethod={session.user.lastLoginMethod}
          />
        </main>
      </div>
    </SidebarProvider>
  );
}
