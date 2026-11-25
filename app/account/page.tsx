import { headers } from "next/headers";

import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { auth } from "@/lib/auth";

export default async function AccountPage() {
  const currentSession = await auth.api.getSession({ headers: await headers() });
  const currentUser = currentSession?.user;

  return (
    <AppShell active="account">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, security, and active sessions.</p>
      </header>
      <ProfileSettings initialName={currentUser?.name ?? "Alex Kim"} initialEmail={currentUser?.email ?? "alex@y4.dev"} />
    </AppShell>
  );
}
