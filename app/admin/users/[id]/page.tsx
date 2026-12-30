import { notFound } from "next/navigation";

import { PageHeading } from "@/components/page-layout";
import { AdminUserSettings } from "@/components/admin-user-settings";
import { Badge } from "@/components/ui/badge";
import { getAdminUser } from "@/lib/admin-users";
import { accountRoleLabels, getAccountRole, isAccountBanned } from "@/lib/account-policy";
import { requireAdminSession } from "@/lib/session";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [actor, entry] = await Promise.all([requireAdminSession(), getAdminUser(id)]);
  if (!entry) notFound();

  const role = getAccountRole(entry.role);
  const banned = isAccountBanned(entry);
  return (
    <>
      <PageHeading title={entry.name} back={{ href: "/admin/users", label: "Users" }}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="min-w-0 wrap-anywhere text-muted-foreground">{entry.email}</p>
          <Badge variant={role === "admin" ? "secondary" : "outline"}>{accountRoleLabels[role]}</Badge>
          {!entry.emailVerified ? <Badge variant="secondary">Email unverified</Badge> : null}
          {banned ? <Badge variant="destructive">Banned</Badge> : null}
        </div>
      </PageHeading>
      <AdminUserSettings key={entry.id} user={entry} role={role} isSelf={id === actor.user.id} banned={banned} />
    </>
  );
}
