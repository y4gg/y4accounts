import { headers } from "next/headers";

import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";
import { auth } from "@/lib/auth";

export default async function AccountPage() {
  const currentSession = await auth.api.getSession({ headers: await headers() });
  const currentUser = currentSession?.user;
  return (
    <AppShell active="account" section="Account" name={currentUser?.name ?? "Alex Kim"}>
      <div className="content">
        <div className="page-intro"><div><p className="eyebrow">Your identity</p><h1>Account settings</h1><p>Manage your profile, security, and active sessions.</p></div></div>
        <ProfileSettings initialName={currentUser?.name ?? "Alex Kim"} initialEmail={currentUser?.email ?? "alex@y4.dev"} />
      </div>
    </AppShell>
  );
}
