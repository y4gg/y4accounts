import type { ReactNode } from "react";

import { AdminMobileNavigation } from "@/components/admin-sidebar";

export function AdminPageHeading({ title, action, children }: {
  title: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-1">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="gym-page-title min-w-0 flex-1">{title}</h1>
        <AdminMobileNavigation />
        {action ? <div className="basis-full md:basis-auto">{action}</div> : null}
      </div>
      {children}
    </header>
  );
}
