import type { ReactNode } from "react";

import { AccountSidebar } from "@/components/account-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { hasAdminRole, hasDeveloperRole } from "@/lib/account-policy";
import type { Session } from "@/lib/auth";
import { cn } from "@/lib/utils";

const pageTitles = {
  "/account": "Account settings",
  "/account/sessions": "Sessions",
  "/account/developer": "Developer",
} as const;

export function AccountDashboard({ page, session, children }: {
  page: keyof typeof pageTitles;
  session?: Session;
  children: ReactNode;
}) {
  const user = session?.user;

  return (
    <SidebarProvider>
      <AccountSidebar
        currentAccount={user ? { id: user.id, name: user.name, email: user.email } : undefined}
        isAdmin={hasAdminRole(user?.role)}
        showDeveloper={hasDeveloperRole(user?.role) && !session?.session.impersonatedBy}
        page={page}
      />
      <div className="min-h-svh min-w-0 flex-1">
        <main className={cn(
          "mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6 md:py-10",
          page === "/account/sessions" ? "max-w-3xl" : "max-w-6xl",
        )}>
          <header className="flex min-h-11 items-center justify-between gap-3">
            <h1 className="gym-page-title">{pageTitles[page]}</h1>
            <SidebarTrigger className="size-11 md:hidden" aria-label="Open account navigation" />
          </header>
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
