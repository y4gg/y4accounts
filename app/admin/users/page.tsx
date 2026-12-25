import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeading } from "@/components/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const directoryClassName = "@container/users";
const directorySearchClassName = "grid items-end gap-3 pb-6 @lg/users:grid-cols-[minmax(0,1fr)_auto_auto]";
const directoryColumnsClassName = "grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_1rem]";
const directoryRowClassName = "grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-4 gap-y-2 py-4 @3xl/users:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_1rem]";
const directoryAccountClassName = "grid min-w-0 gap-0.5 wrap-anywhere leading-snug";
const directoryChevronClassName = "col-start-2 row-span-2 row-start-1 @3xl/users:col-start-auto @3xl/users:row-span-1 @3xl/users:row-start-auto";

type UsersPageProps = {
  searchParams: Promise<{ q?: string; filter?: string; page?: string }>;
};

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <>
      <PageHeading title="Users" />
      <Suspense fallback={<UserDirectorySkeleton />}>
        <UserDirectory searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function UserDirectoryColumns() {
  return (
    <div aria-hidden="true" className={cn(directoryColumnsClassName, "hidden gap-4 border-b border-input pb-2 text-sm font-semibold text-muted-foreground @3xl/users:grid")}>
      <span>Account</span><span>Access</span><span>Two-factor authentication</span>
    </div>
  );
}

function UserDirectorySkeleton() {
  return (
    <div className={directoryClassName}>
      <div className={directorySearchClassName}>
        <div className="grid gap-2">
          <div className="grid h-5.5 content-center"><Skeleton className="h-3.5 w-40" /></div>
          <Skeleton className="h-11 rounded-md" />
        </div>
        <div className="grid gap-2 @lg/users:w-33">
          <div className="grid h-5.5 content-center"><Skeleton className="h-3.5 w-22" /></div>
          <Skeleton className="h-11 rounded-md" />
        </div>
        <Skeleton className="h-11 w-18 rounded-md" />
      </div>
      <UserDirectoryResultsSkeleton />
    </div>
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
    <div className={directoryClassName}>
      <form action="/admin/users" className={directorySearchClassName}>
        <div className="grid gap-2">
          <Label htmlFor="user-search">Name, username, or email</Label>
          <Input id="user-search" type="search" name="q" defaultValue={query} maxLength={200} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-filter">Account status</Label>
          <select id="user-filter" className="field focus-ring" name="filter" defaultValue={filter}>
            {filters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <Button className="justify-self-start" type="submit">Search</Button>
      </form>
      <Suspense fallback={<UserDirectoryResultsSkeleton />}>
        <UserDirectoryResults query={query} filter={filter} page={page} />
      </Suspense>
    </div>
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
                <Link href={`/admin/users/${encodeURIComponent(entry.id)}`} className={cn(directoryRowClassName, "focus-ring group hover:bg-muted")}>
                  <span className={directoryAccountClassName}>
                    <span>
                      <span className="font-semibold group-hover:underline">{entry.name}</span>{" "}
                      <span className="text-sm text-muted-foreground">{entry.username}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">{entry.email}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-2 @3xl/users:contents">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm">{accountRoleLabels[getAccountRole(entry.role)]}</span>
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
        <p className="border-t py-6 text-muted-foreground">{query || filter || page > 1 ? "No users match this search." : "No users have registered yet."}</p>
      )}

      {page > 1 || hasNextPage ? (
        <nav aria-label="User directory pages" className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}><ChevronLeft aria-hidden="true" /> Previous</Link></Button> : <span />}
          <span className="text-sm text-muted-foreground">Page {page}</span>
          {hasNextPage ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Next <ChevronRight aria-hidden="true" /></Link></Button> : <span />}
        </nav>
      ) : null}
    </>
  );
}
