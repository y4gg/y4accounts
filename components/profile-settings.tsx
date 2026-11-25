"use client";

import { useState, useTransition } from "react";
import { Monitor, Smartphone } from "lucide-react";

import { updateProfileAction } from "@/app/actions";

export function ProfileSettings({ initialName, initialEmail }: { initialName: string; initialEmail: string }) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    startTransition(async () => {
      const result = await updateProfileAction(new FormData(event.currentTarget));
      if (result.ok) setSaved(true);
    });
  }

  return (
    <div className="profile-grid">
      <div>
        <section className="settings-card">
          <h2>Profile details</h2>
          <p>These details are shown anywhere your Y4 identity appears.</p>
          <div className="profile-avatar"><span className="avatar">{initialName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><div><strong>{initialName}</strong><span>Personal account</span></div></div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field"><label htmlFor="profile-name">Full name</label><input id="profile-name" name="name" defaultValue={initialName} required /></div>
              <div className="field"><label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" defaultValue={initialEmail} disabled /></div>
              <div className="field"><label htmlFor="profile-timezone">Timezone</label><select id="profile-timezone" name="timezone" defaultValue="Europe/Berlin"><option value="Europe/Berlin">Berlin (UTC +01:00)</option><option value="America/New_York">New York (UTC -05:00)</option><option value="Asia/Tokyo">Tokyo (UTC +09:00)</option></select></div>
            </div>
            <div className="settings-actions">{saved ? <p className="form-success">Changes saved</p> : null}<button className="button button-primary" type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save changes"}</button></div>
          </form>
        </section>
        <section className="settings-card">
          <h2>Security</h2>
          <p>Keep your account protected with a few simple controls.</p>
          <div className="security-item"><div><strong>Password</strong><span>Last changed 2 months ago</span></div><button className="button button-secondary" type="button">Change</button></div>
          <div className="security-item"><div><strong>Two-factor authentication</strong><span>Add an extra layer of protection.</span></div><button className="button button-secondary" type="button">Set up</button></div>
        </section>
      </div>
      <div>
        <section className="settings-card">
          <h2>Active sessions</h2>
          <p>Devices currently signed in to your account.</p>
          <div className="session-list">
            <div className="session"><span className="session-icon"><Monitor size={15} /></span><div><strong>Chrome on macOS <span style={{ color: "var(--lime)", fontSize: 10 }}>• Current</span></strong><span>Berlin, Germany · Just now</span></div></div>
            <div className="session"><span className="session-icon"><Smartphone size={15} /></span><div><strong>Safari on iPhone</strong><span>Berlin, Germany · 2 days ago</span></div></div>
          </div>
          <button className="button button-danger" style={{ width: "100%", marginTop: 24 }} type="button">Sign out other sessions</button>
        </section>
        <section className="settings-card"><h2>Danger zone</h2><p>Delete your identity and all account data.</p><button className="button button-danger" type="button">Delete account</button></section>
      </div>
    </div>
  );
}
