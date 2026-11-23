import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";

export default function AccountPage() {
  return (
    <AppShell active="account" section="Account" name="Alex Kim">
      <div className="content">
        <div className="page-intro"><div><p className="eyebrow">Your identity</p><h1>Account settings</h1><p>Manage your profile, security, and active sessions.</p></div></div>
        <ProfileSettings />
      </div>
    </AppShell>
  );
}
