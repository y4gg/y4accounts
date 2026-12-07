import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHeading } from "@/components/admin-page-heading";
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
      <div className="grid gap-1">
        <Link href="/admin/users" className="gym-focus flex min-h-8 w-fit items-center gap-1 rounded-md pr-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" /> Users
        </Link>
        <AdminPageHeading title={entry.name}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="min-w-0 wrap-anywhere text-muted-foreground">{entry.email}</p>
            <Badge variant={role === "admin" ? "secondary" : "outline"}>{accountRoleLabels[role]}</Badge>
            {!entry.emailVerified ? <Badge variant="secondary">Email unverified</Badge> : null}
            {banned ? <Badge variant="destructive">Banned</Badge> : null}
          </div>
        </AdminPageHeading>
      </div>
      <AdminUserSettings key={entry.id} user={entry} role={role} isSelf={id === actor.user.id} banned={banned} />
    </>
  );
}
