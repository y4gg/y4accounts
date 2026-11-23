import Link from "next/link";
import { ArrowLeft, Check, Copy, Terminal } from "lucide-react";

import { AppShell } from "@/components/app-shell";

export default function DocsPage() {
  return (
    <AppShell active="admin" section="Documentation" name="Alex Kim">
      <div className="content">
        <div className="page-intro"><div><p className="eyebrow">Build with Y4</p><h1>Connect an app</h1><p>Give your product a secure identity layer in a few minutes.</p></div></div>
        <div className="profile-grid"><section className="settings-card"><h2>Quick start</h2><p>Install the Y4 SDK and point your app at the application credentials from your dashboard.</p><div style={{ display: "grid", gap: 10, marginBottom: 23 }}><div className="security-item"><span className="session-icon"><Check size={15} /></span><div><strong>Create an application</strong><span>Generate client credentials in Applications.</span></div></div><div className="security-item"><span className="session-icon"><Terminal size={15} /></span><div><strong>Install the SDK</strong><span>Use the package for your framework.</span></div></div></div><div style={{ position: "relative", border: "1px solid var(--line)", borderRadius: 8, padding: "18px 42px 18px 17px", background: "#0c1119", color: "#c7d1dc", fontFamily: "Space Mono, monospace", fontSize: 11 }}>bun add @y4/accounts<button className="icon-button" style={{ position: "absolute", top: 10, right: 10 }} type="button" aria-label="Copy install command"><Copy size={13} /></button></div></section><section className="settings-card"><h2>Need a hand?</h2><p>Read the integration guide or reach out to the team behind Y4.</p><Link className="button button-primary" href="/admin">View your applications</Link><Link className="button button-secondary" style={{ width: "100%", marginTop: 10 }} href="/dashboard"><ArrowLeft size={14} /> Back to overview</Link></section></div>
      </div>
    </AppShell>
  );
}
