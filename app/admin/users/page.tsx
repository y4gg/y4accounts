import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";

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
      <header className="gym-panel gym-hero grid gap-2">
        <h1 className="gym-page-title">Users</h1>
        <p className="text-muted-foreground">Manage user profiles, account access, and sign-in security.</p>
      </header>
      <Card className="gap-0 overflow-hidden py-0">
        <form action="/admin/users" className="grid gap-3 border-b p-4 sm:flex sm:items-center sm:px-5">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <Input className="h-10 pl-9" type="search" aria-label="Search users" name="q" placeholder="Search name or email" defaultValue={query} maxLength={200} />
          </div>
          <div className="flex items-center gap-2">
            <select className="gym-focus h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 text-sm" aria-label="Filter by account status" name="filter" defaultValue={filter}>
              {filters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <Button className="h-10 px-4" type="submit">Search</Button>
          </div>
        </form>

        {users.length ? (
          <>
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1.8fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_1rem] gap-3 border-b bg-muted/40 px-5 py-2.5 text-sm font-medium text-muted-foreground md:grid">
              <span>Account</span><span>Access</span><span>Two-factor authentication</span>
            </div>
            <ul className="divide-y">
              {users.map((entry) => (
                <li key={entry.id}>
                  <Link href={`/admin/users/${encodeURIComponent(entry.id)}`} className="gym-focus grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-3 gap-y-2 px-4 py-3 hover:bg-muted/50 sm:px-5 md:grid-cols-[minmax(0,1.8fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_1rem]">
                    <span className="grid min-w-0">
                      <span className="truncate font-semibold">{entry.name}</span>
                      <span className="truncate text-sm text-muted-foreground">{entry.email}</span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      <Badge variant={hasAdminRole(entry.role) ? "secondary" : "outline"}>{hasAdminRole(entry.role) ? "Admin" : "User"}</Badge>
                      {isAccountBanned(entry, now) ? <Badge variant="destructive">Banned</Badge> : null}
                      {entry.profileLocked ? <Badge variant="outline">Profile locked</Badge> : null}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {entry.twoFactorRequired
                        ? entry.twoFactorEnabled ? "2FA required · Enrolled" : "2FA required · Setup pending"
                        : entry.twoFactorEnabled ? "2FA enabled" : "2FA off"}
                    </span>
                    <ChevronRight className="col-start-2 row-start-1 size-4 text-muted-foreground md:col-start-auto md:row-start-auto" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="px-5 py-8 text-sm text-muted-foreground">{query || filter || page > 1 ? "No users match this search." : "No users have registered yet."}</p>
        )}

        {page > 1 || hasNextPage ? (
          <nav aria-label="User directory pages" className="flex items-center justify-between gap-2 border-t px-4 py-3 sm:px-5">
            {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}><ChevronLeft /> Previous</Link></Button> : <span />}
            <span className="text-sm text-muted-foreground">Page {page}</span>
            {hasNextPage ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Next <ChevronRight /></Link></Button> : <span />}
          </nav>
        ) : null}
      </Card>
    </>
  );
}
