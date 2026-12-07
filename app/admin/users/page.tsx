import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeading } from "@/components/admin-page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { accountRoleLabels, getAccountRole, isAccountBanned } from "@/lib/account-policy";
import { listAdminUsers } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

const filters = [
  { value: "", label: "All accounts" },
  { value: "banned", label: "Banned" },
  { value: "locked", label: "Profile locked" },
  { value: "2fa", label: "2FA required" },
] as const;

const directoryCardClassName = "@container/users gap-0 py-0";
const directorySearchClassName = "grid items-end gap-3 border-b p-4 @lg/users:grid-cols-[minmax(0,1fr)_auto_auto] @lg/users:px-6";
const directoryColumnsClassName = "grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_1rem]";
const directoryRowClassName = "grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-4 gap-y-2 px-4 py-4 @lg/users:px-6 @3xl/users:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_1rem]";
const directoryAccountClassName = "grid min-w-0 gap-0.5 wrap-anywhere leading-snug";
const directoryChevronClassName = "col-start-2 row-span-2 row-start-1 @3xl/users:col-start-auto @3xl/users:row-span-1 @3xl/users:row-start-auto";

type UsersPageProps = {
  searchParams: Promise<{ q?: string; filter?: string; page?: string }>;
};

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <>
      <AdminPageHeading title="Users" />
      <Suspense fallback={<UserDirectorySkeleton />}>
        <UserDirectory searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function UserDirectoryColumns() {
  return (
    <div aria-hidden="true" className={cn(directoryColumnsClassName, "hidden gap-4 border-b bg-muted px-6 py-3 text-sm font-semibold text-muted-foreground @3xl/users:grid")}>
      <span>Account</span><span>Access</span><span>Two-factor authentication</span>
    </div>
  );
}

function UserDirectorySkeleton() {
  return (
    <Card className={directoryCardClassName}>
      <div className={directorySearchClassName}>
        <div className="grid gap-2">
          <div className="grid h-5.5 content-center"><Skeleton className="h-3.5 w-40" /></div>
          <Skeleton className="h-11 rounded-xl" />
        </div>
        <div className="grid gap-2 @lg/users:w-33">
          <div className="grid h-5.5 content-center"><Skeleton className="h-3.5 w-22" /></div>
          <Skeleton className="h-11 rounded-xl" />
        </div>
        <Skeleton className="h-11 w-18 rounded-xl" />
      </div>
      <UserDirectoryResultsSkeleton />
    </Card>
  );
}

function UserDirectoryResultsSkeleton() {
  return (
    <>
      <LoadingStatus>Loading users…</LoadingStatus>
      <UserDirectoryColumns />
      <ul aria-hidden="true" className="divide-y">
        {["w-23", "w-30", "w-26"].map((width) => (
          <li key={width} className={directoryRowClassName}>
            <div className={directoryAccountClassName}>
              <span className="grid h-lh items-center"><Skeleton className={`h-3.5 ${width}`} /></span>
              <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-24" /></span>
              <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-44" /></span>
            </div>
            <div className="flex items-center gap-3 @3xl/users:contents">
              <Skeleton className="h-5.5 w-11" />
              <Skeleton className="h-3 w-20 shrink" />
            </div>
            <ChevronRight className={cn(directoryChevronClassName, "size-4 text-muted-foreground/50")} />
          </li>
        ))}
      </ul>
    </>
  );
}

async function UserDirectory({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const filter = filters.find(({ value }) => value === params.filter)?.value ?? "";
  const pageNumber = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  return (
    <Card className={directoryCardClassName}>
      <form action="/admin/users" className={directorySearchClassName}>
        <div className="grid gap-2">
          <Label htmlFor="user-search">Name, username, or email</Label>
          <Input id="user-search" type="search" name="q" defaultValue={query} maxLength={200} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-filter">Account status</Label>
          <select id="user-filter" className="gym-well gym-focus h-11 min-w-0 rounded-xl px-3 text-base" name="filter" defaultValue={filter}>
            {filters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <Button className="justify-self-start" type="submit">Search</Button>
      </form>
      <Suspense fallback={<UserDirectoryResultsSkeleton />}>
        <UserDirectoryResults query={query} filter={filter} page={page} />
      </Suspense>
    </Card>
  );
}

async function UserDirectoryResults({ query, filter, page }: Parameters<typeof listAdminUsers>[0]) {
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
      {users.length ? (
        <>
          <UserDirectoryColumns />
          <ul className="divide-y">
            {users.map((entry) => (
              <li key={entry.id}>
                <Link href={`/admin/users/${encodeURIComponent(entry.id)}`} className={cn(directoryRowClassName, "hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring")}>
                  <span className={directoryAccountClassName}>
                    <span className="font-semibold">{entry.name}</span>
                    <span className="text-sm text-muted-foreground">{entry.username}</span>
                    <span className="text-sm text-muted-foreground">{entry.email}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-2 @3xl/users:contents">
                    <span className="flex flex-wrap gap-1">
                      <Badge variant={getAccountRole(entry.role) === "admin" ? "secondary" : "outline"}>{accountRoleLabels[getAccountRole(entry.role)]}</Badge>
                      {!entry.emailVerified ? <Badge variant="secondary">Email unverified</Badge> : null}
                      {isAccountBanned(entry, now) ? <Badge variant="destructive">Banned</Badge> : null}
                      {entry.profileLocked ? <Badge variant="outline">Profile locked</Badge> : null}
                      {entry.usernameLocked ? <Badge variant="outline">Username locked</Badge> : null}
                    </span>
                    <span className="text-sm leading-snug text-muted-foreground">
                      {entry.twoFactorRequired
                        ? entry.twoFactorEnabled ? "2FA required (enrolled)" : "2FA required (setup pending)"
                        : entry.twoFactorEnabled ? "2FA enabled" : "2FA off"}
                    </span>
                  </span>
                  <ChevronRight className={cn(directoryChevronClassName, "size-4 text-muted-foreground")} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="px-4 py-6 text-muted-foreground @lg/users:px-6">{query || filter || page > 1 ? "No users match this search." : "No users have registered yet."}</p>
      )}

      {page > 1 || hasNextPage ? (
        <nav aria-label="User directory pages" className="flex flex-wrap items-center justify-between gap-2 border-t p-4 @lg/users:px-6">
          {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}><ChevronLeft aria-hidden="true" /> Previous</Link></Button> : <span />}
          <span className="text-sm text-muted-foreground">Page {page}</span>
          {hasNextPage ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Next <ChevronRight aria-hidden="true" /></Link></Button> : <span />}
        </nav>
      ) : null}
    </>
  );
}
