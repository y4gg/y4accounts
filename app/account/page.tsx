import Link from "next/link";
import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import { userAgentFromString } from "next/server";

import { AccountSidebar } from "@/components/account-sidebar";
import { BrandMark } from "@/components/brand-mark";
import { ProfileSettings } from "@/components/profile-settings";
import { Button } from "@/components/ui/button";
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
        <header className="y4-account-header sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
          <nav aria-label="Account navigation" className="mx-auto flex min-h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger className="md:hidden" aria-label="Open account navigation" />
              <div className="shrink-0"><BrandMark /></div>
            </div>
            <div className="hidden shrink-0 items-center justify-end gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <a href="https://y4.gg" target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden="true" />
                  Y4 websites
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/login?switch=true">Sign in another account</Link>
              </Button>
              {isAdmin ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin">Admin dashboard</Link>
                </Button>
              ) : null}
            </div>
          </nav>
        </header>
        <main className="y4-account-main mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
          <div className="gym-panel gym-hero grid gap-2">
            <h1 className="gym-page-title">Account settings</h1>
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
