import type { ReactNode } from "react";

import { AppHeader } from "@/components/app-header";
import { PageHeading, PageMain } from "@/components/page-layout";
import { hasAdminRole, hasDeveloperRole } from "@/lib/account-policy";
import type { Session } from "@/lib/auth";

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
  const showDeveloper = hasDeveloperRole(user?.role) && !session?.session.impersonatedBy;

  return (
    <>
      <AppHeader
        area="Account"
        navigation={[
          { href: "/account", label: "Settings" },
          { href: "/account/sessions", label: "Sessions" },
          ...(showDeveloper ? [{ href: "/account/developer", label: "Developer" }] : []),
        ]}
        crossLink={hasAdminRole(user?.role) ? { href: "/admin", label: "Admin" } : undefined}
        currentAccount={user ? { id: user.id, name: user.name, email: user.email } : undefined}
      />
      <PageMain>
        <PageHeading title={pageTitles[page]} />
        {children}
      </PageMain>
    </>
  );
}
