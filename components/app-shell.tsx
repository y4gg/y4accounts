import { AppSidebar } from "@/components/app-sidebar";
import { AppTopbar } from "@/components/app-topbar";

export function AppShell({ children, active, section, name }: { children: React.ReactNode; active: "overview" | "account" | "admin"; section: string; name?: string }) {
  return (
    <main className="app-shell">
      <AppSidebar active={active} />
      <div className="workspace">
        <AppTopbar section={section} name={name} />
        {children}
      </div>
    </main>
  );
}
