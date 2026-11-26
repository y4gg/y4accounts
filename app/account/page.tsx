import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { hasAdminRole, requireSession } from "@/lib/session";

export default async function AccountPage() {
  const session = await requireSession();

  return (
    <AppShell active="account" isAdmin={hasAdminRole(session)}>
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, security, and active sessions.</p>
      </header>
      <ProfileSettings initialName={session.user.name} initialEmail={session.user.email} />
    </AppShell>
  );
}
