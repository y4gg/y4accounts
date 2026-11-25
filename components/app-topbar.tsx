import { Bell } from "lucide-react";

export function AppTopbar({ section, name = "You" }: { section: string; name?: string }) {
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return (
    <header className="topbar">
      <div className="breadcrumbs"><strong>Y4 Accounts</strong><span style={{ margin: "0 8px", color: "#555c68" }}>/</span>{section}</div>
      <div className="topbar-actions">
        <button className="icon-button" type="button" aria-label="Notifications"><Bell size={15} /></button>
        <span className="avatar" aria-label={`Signed in as ${name}`}>{initials || "YO"}</span>
      </div>
    </header>
  );
}
