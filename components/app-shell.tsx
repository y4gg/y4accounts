import { AppSidebar } from "@/components/app-sidebar";

export function AppShell({ children, active }: { children: React.ReactNode; active: "overview" | "account" | "admin" }) {
  return (
    <main className="app-shell">
      <AppSidebar active={active} />
      <div className="workspace">{children}</div>
    </main>
  );
}
