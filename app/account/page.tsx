import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { userAgentFromString } from "next/server";

import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { auth, enabledSocialProviders } from "@/lib/auth";
import { db } from "@/lib/db";
import { account, session } from "@/lib/db/schema";
import { socialAuthError } from "@/lib/social-auth";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const currentSession = await auth.api.getSession({ headers: await headers() });
  if (!currentSession) redirect("/login");

  const [activeSessions, signInMethods, { error }] = await Promise.all([
    db.select({
      id: session.id,
      userAgent: session.userAgent,
      createdAt: session.createdAt,
    }).from(session)
      .where(and(eq(session.userId, currentSession.user.id), gt(session.expiresAt, new Date())))
      .orderBy(desc(session.createdAt)),
    db.select({ providerId: account.providerId, hasPassword: isNotNull(account.password).mapWith(Boolean) })
      .from(account).where(eq(account.userId, currentSession.user.id)),
    searchParams,
  ]);

  const sessions = activeSessions.map((entry) => {
    const { browser, os, device } = userAgentFromString(entry.userAgent ?? "");
    return {
      id: entry.id,
      current: entry.id === currentSession.session.id,
      device: [browser.name, os.name].filter(Boolean).join(" on ") || "Unknown device",
      mobile: device.type === "mobile" || device.type === "tablet",
      signedInAt: entry.createdAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" }),
    };
  });

  return (
    <AppShell active="account">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, security, and active sessions.</p>
      </header>
      <ProfileSettings
        initialName={currentSession.user.name}
        initialEmail={currentSession.user.email}
        hasPassword={signInMethods.some((method) => method.providerId === "credential" && method.hasPassword)}
        providers={enabledSocialProviders.map((id) => ({ id, connected: signInMethods.some((method) => method.providerId === id) }))}
        providerError={socialAuthError(error, "connect")}
        twoFactorEnabled={!!currentSession.user.twoFactorEnabled}
        sessions={sessions}
      />
    </AppShell>
  );
}
