import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminUserSettings } from "@/components/admin-user-settings";
import { Badge } from "@/components/ui/badge";
import { getAdminUser } from "@/lib/admin-users";
import { isAccountBanned } from "@/lib/account-policy";
import { hasAdminRole } from "@/lib/auth";
import { requireAdminSession } from "@/lib/session";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [actor, entry] = await Promise.all([requireAdminSession(), getAdminUser(id)]);
  if (!entry) notFound();

  const isAdmin = hasAdminRole(entry.role);
  const banned = isAccountBanned(entry);
  return (
    <>
      <header className="gym-panel gym-hero grid gap-2">
        <Link href="/admin/users" className="gym-focus mb-1 flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" /> Users
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="gym-page-title wrap-anywhere">{entry.name}</h1>
          <Badge variant={isAdmin ? "secondary" : "outline"}>{isAdmin ? "Admin" : "User"}</Badge>
          {banned ? <Badge variant="destructive">Banned</Badge> : null}
        </div>
        <p className="wrap-anywhere text-muted-foreground">{entry.email}</p>
      </header>
      <AdminUserSettings key={entry.id} user={entry} isAdmin={isAdmin} isSelf={id === actor.user.id} banned={banned} />
    </>
  );
}
