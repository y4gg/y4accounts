import type { ReactNode } from "react";

import { AppHeader } from "@/components/app-header";
import { PageHeading, PageMain } from "@/components/page-layout";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { hasAdminRole, hasDeveloperRole } from "@/lib/account-policy";
import type { Session } from "@/lib/auth";

const pageTitles = {
  "/account/sessions": "Sessions",
  "/account/developer": "Developer",
} as const;

export function AccountDashboard({ page, session, children }: {
  page: "/account" | keyof typeof pageTitles;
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
        {page === "/account" ? <AccountHeading user={user} /> : <PageHeading title={pageTitles[page]} />}
        {children}
      </PageMain>
    </>
  );
}

function AccountHeading({ user }: { user?: Session["user"] }) {
  const initials = user?.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <PageHeading
      title={user ? user.name : <><span className="sr-only">Account settings</span><Skeleton className="my-1 h-9 w-52 rounded-md" /></>}
      media={user ? (
        <Avatar aria-hidden="true" className="size-20 sm:size-24">
          <AvatarFallback className="text-2xl sm:text-3xl">{initials}</AvatarFallback>
        </Avatar>
      ) : <Skeleton className="size-20 rounded-full sm:size-24" />}
    >
      {user
        ? <p className="wrap-anywhere text-muted-foreground">{user.email}</p>
        : <div className="grid h-lh items-center"><Skeleton className="h-4 w-40" /></div>}
    </PageHeading>
  );
}
