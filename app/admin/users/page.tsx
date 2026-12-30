import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeading } from "@/components/page-layout";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { accountRoleLabels, getAccountRole, isAccountBanned } from "@/lib/account-policy";
import { adminUserPageSize, listAdminUsers } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

const filters = [
  { value: "", label: "All accounts" },
  { value: "banned", label: "Banned" },
  { value: "locked", label: "Profile locked" },
  { value: "2fa", label: "2FA required" },
] as const;

const skeletonNameWidths = ["w-23", "w-30", "w-26"];

const directoryRowClassName = "flex items-center gap-4";
const directoryDetailsClassName = "grid min-w-0 flex-1 gap-x-4 gap-y-2 @xl/page:grid-cols-[minmax(0,1fr)_auto] @xl/page:items-center";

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

function UserDirectorySkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-14 rounded-full" />
      <div className="flex flex-wrap gap-2">
        {["w-28", "w-20", "w-30", "w-29"].map((width) => <Skeleton key={width} className={`h-9 rounded-full ${width}`} />)}
      </div>
      <UserDirectoryResultsSkeleton />
    </div>
  );
}

function UserDirectoryResultsSkeleton() {
  return (
    <>
      <LoadingStatus>Loading users…</LoadingStatus>
      <ul aria-hidden="true" className="segments max-h-svh overflow-hidden">
        {Array.from({ length: adminUserPageSize }, (_, index) => (
          <li key={index} className={directoryRowClassName}>
            <Skeleton className="size-11 rounded-full" />
            <div className="min-w-0 flex-1 leading-snug">
              <span className="grid h-lh items-center"><Skeleton className={`h-4 ${skeletonNameWidths[index % skeletonNameWidths.length]}`} /></span>
              <span className="grid h-lh items-center text-sm"><Skeleton className="h-3 w-44" /></span>
            </div>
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
    <div className="grid gap-4">
      <form action="/admin/users" role="search" className="relative">
        <Label htmlFor="user-search" className="sr-only">Name, username, or email</Label>
        <Input id="user-search" type="search" name="q" defaultValue={query} maxLength={200} placeholder="Name, username, or email" className="h-14 rounded-full bg-card ps-6 pe-16" />
        {filter ? <input type="hidden" name="filter" value={filter} /> : null}
        <Button type="submit" size="icon" className="absolute top-1.5 right-1.5 size-11" aria-label="Search">
          <Search className="size-5" aria-hidden="true" />
        </Button>
      </form>
      <nav aria-label="Account status" className="flex flex-wrap gap-2">
        {filters.map(({ value, label }) => (
          <Link
            key={value}
            href={directoryLink({ query, filter: value })}
            aria-current={value === filter ? "true" : undefined}
            className="focus-ring rounded-full bg-tonal px-4 py-1.5 text-sm leading-6 font-medium transition-colors hover:bg-tonal-hover aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
          >
            {label}
          </Link>
        ))}
      </nav>
      <Suspense fallback={<UserDirectoryResultsSkeleton />}>
        <UserDirectoryResults query={query} filter={filter} page={page} />
      </Suspense>
    </div>
  );
}

function directoryLink({ query, filter, page = 1 }: { query: string; filter: string; page?: number }) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (filter) params.set("filter", filter);
  if (page > 1) params.set("page", String(page));
  return `/admin/users${params.size ? `?${params}` : ""}`;
}

async function UserDirectoryResults({ query, filter, page }: Parameters<typeof listAdminUsers>[0]) {
  const { users, hasNextPage } = await listAdminUsers({ query, filter, page });
  const now = Date.now();

  const pageLink = (value: number) => directoryLink({ query, filter, page: value });

  return (
    <>
      {users.length ? (
        <ul className="segments">
          {users.map((entry) => (
            <li key={entry.id} className="p-0!">
              <Link href={`/admin/users/${encodeURIComponent(entry.id)}`} className={cn(directoryRowClassName, "focus-ring group rounded-[inherit] px-5 py-4 transition-colors hover:bg-tonal-subtle")}>
                <Avatar aria-hidden="true" className="size-11">
                  <AvatarFallback className="text-base">{(entry.name || entry.email).slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className={directoryDetailsClassName}>
                  <span className="grid min-w-0 leading-snug wrap-anywhere">
                    <span>
                      <span className="font-medium">{entry.name}</span>{" "}
                      <span className="text-sm text-muted-foreground">{entry.username}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">{entry.email}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 empty:hidden @xl/page:max-w-72 @xl/page:justify-end">
                    {isAccountBanned(entry, now) ? <Badge variant="destructive">Banned</Badge> : null}
                    {getAccountRole(entry.role) !== "user" ? <Badge variant="secondary">{accountRoleLabels[getAccountRole(entry.role)]}</Badge> : null}
                    {!entry.emailVerified ? <Badge variant="outline">Email unverified</Badge> : null}
                    {entry.profileLocked ? <Badge variant="outline">Profile locked</Badge> : null}
                    {entry.usernameLocked ? <Badge variant="outline">Username locked</Badge> : null}
                    {entry.twoFactorRequired
                      ? <Badge variant="outline">{entry.twoFactorEnabled ? "2FA required" : "2FA setup pending"}</Badge>
                      : entry.twoFactorEnabled ? <Badge variant="outline">2FA on</Badge> : null}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="segments"><p className="text-muted-foreground">{query || filter || page > 1 ? "No users match this search." : "No users have registered yet."}</p></div>
      )}

      {page > 1 || hasNextPage ? (
        <nav aria-label="User directory pages" className="flex flex-wrap items-center justify-between gap-2">
          {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}><ChevronLeft aria-hidden="true" /> Previous</Link></Button> : <span />}
          <span className="text-sm text-muted-foreground">Page {page}</span>
          {hasNextPage ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Next <ChevronRight aria-hidden="true" /></Link></Button> : <span />}
        </nav>
      ) : null}
    </>
  );
}
