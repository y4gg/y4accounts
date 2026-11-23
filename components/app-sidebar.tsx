import Link from "next/link";
import { KeyRound, LayoutDashboard, Settings2, ShieldCheck } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";

export function AppSidebar({ active }: { active: "overview" | "account" | "admin" }) {
  return (
    <aside className="app-sidebar">
      <BrandMark showName />
      <div className="sidebar-label">Workspace</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <Link className={`sidebar-link ${active === "overview" ? "active" : ""}`} href="/dashboard"><LayoutDashboard size={16} /><span>Overview</span></Link>
        <Link className={`sidebar-link ${active === "account" ? "active" : ""}`} href="/account"><Settings2 size={16} /><span>Account</span></Link>
      </nav>
      <div className="sidebar-label">Developer</div>
      <nav className="sidebar-nav">
        <Link className={`sidebar-link ${active === "admin" ? "active" : ""}`} href="/admin"><KeyRound size={16} /><span>Applications</span></Link>
        <Link className="sidebar-link" href="/docs"><ShieldCheck size={16} /><span>Documentation</span></Link>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-link" style={{ cursor: "default" }}><span className="signal-dot" /><span>System healthy</span></div>
      </div>
    </aside>
  );
}
