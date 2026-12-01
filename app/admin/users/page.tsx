import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isAccountBanned } from "@/lib/account-policy";
import { listAdminUsers } from "@/lib/admin-users";
import { hasAdminRole } from "@/lib/auth";

const filters = [
  { value: "", label: "All accounts" },
  { value: "banned", label: "Banned" },
  { value: "locked", label: "Profile locked" },
  { value: "2fa", label: "2FA required" },
] as const;

export default async function UsersPage({ searchParams }: {
  searchParams: Promise<{ q?: string; filter?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const filter = filters.find(({ value }) => value === params.filter)?.value ?? "";
  const pageNumber = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  const { users, hasNextPage } = await listAdminUsers({ query, filter, page });
  const now = Date.now();

  function pageLink(value: number) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (filter) params.set("filter", filter);
    if (value > 1) params.set("page", String(value));
    return `/admin/users${params.size ? `?${params}` : ""}`;
  }

  return (
    <>
      <AdminPageHeading title="Users" />
      <Card className="gap-0 overflow-hidden py-0">
        <form action="/admin/users" className="grid gap-2 border-b p-3 sm:flex sm:items-center sm:px-4">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-10 pl-8 sm:h-8" type="search" aria-label="Search users" name="q" placeholder="Search name or email" defaultValue={query} maxLength={200} />
          </div>
          <div className="flex items-center gap-2">
            <select className="gym-focus h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 text-sm sm:h-8" aria-label="Filter by account status" name="filter" defaultValue={filter}>
              {filters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <Button className="h-10 sm:h-8" type="submit">Search</Button>
          </div>
        </form>

        {users.length ? (
          <>
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1.8fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_1rem] gap-2 border-b bg-muted/40 px-4 py-1.5 text-sm font-medium text-muted-foreground md:grid">
              <span>Account</span><span>Access</span><span>Two-factor authentication</span>
            </div>
            <ul className="divide-y">
              {users.map((entry) => (
                <li key={entry.id}>
                  <Link href={`/admin/users/${encodeURIComponent(entry.id)}`} className="grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-2 gap-y-1 px-3 py-2 hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-4 md:grid-cols-[minmax(0,1.8fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_1rem]">
                    <span className="grid min-w-0 leading-snug">
                      <span className="truncate text-sm font-semibold">{entry.name}</span>
                      <span className="truncate text-xs text-muted-foreground">{entry.email}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 md:contents">
                      <span className="flex flex-wrap gap-1">
                        <Badge variant={hasAdminRole(entry.role) ? "secondary" : "outline"}>{hasAdminRole(entry.role) ? "Admin" : "User"}</Badge>
                        {isAccountBanned(entry, now) ? <Badge variant="destructive">Banned</Badge> : null}
                        {entry.profileLocked ? <Badge variant="outline">Profile locked</Badge> : null}
                      </span>
                      <span className="text-xs leading-snug text-muted-foreground">
                        {entry.twoFactorRequired
                          ? entry.twoFactorEnabled ? "2FA required · Enrolled" : "2FA required · Setup pending"
                          : entry.twoFactorEnabled ? "2FA enabled" : "2FA off"}
                      </span>
                    </span>
                    <ChevronRight className="col-start-2 row-span-2 row-start-1 size-4 text-muted-foreground md:col-start-auto md:row-span-1 md:row-start-auto" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="px-4 py-6 text-sm text-muted-foreground">{query || filter || page > 1 ? "No users match this search." : "No users have registered yet."}</p>
        )}

        {page > 1 || hasNextPage ? (
          <nav aria-label="User directory pages" className="flex items-center justify-between gap-2 border-t px-3 py-2 sm:px-4">
            {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}><ChevronLeft /> Previous</Link></Button> : <span />}
            <span className="text-sm text-muted-foreground">Page {page}</span>
            {hasNextPage ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Next <ChevronRight /></Link></Button> : <span />}
          </nav>
        ) : null}
      </Card>
    </>
  );
}
