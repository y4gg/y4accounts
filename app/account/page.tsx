import { and, desc, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { userAgentFromString } from "next/server";

import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session } from "@/lib/db/schema";

export default async function AccountPage() {
  const currentSession = await auth.api.getSession({ headers: await headers() });
  if (!currentSession) redirect("/login");

  const activeSessions = await db.select({
    id: session.id,
    userAgent: session.userAgent,
    createdAt: session.createdAt,
  }).from(session)
    .where(and(eq(session.userId, currentSession.user.id), gt(session.expiresAt, new Date())))
    .orderBy(desc(session.createdAt));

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
        twoFactorEnabled={!!currentSession.user.twoFactorEnabled}
        sessions={sessions}
      />
    </AppShell>
  );
}
