import { AppMobileNavigation, AppSidebar, type WorkspacePage } from "@/components/app-sidebar";

export function AppShell({ children, active }: { children: React.ReactNode; active: WorkspacePage }) {
  return (
    <div className="flex min-h-svh">
      <AppSidebar active={active} />
      <main className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6 md:py-8 lg:px-8">
        <AppMobileNavigation active={active} />
        {children}
      </main>
    </div>
  );
}
