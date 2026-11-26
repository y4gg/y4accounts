import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { ProfileSettings } from "@/components/profile-settings";
import { Button } from "@/components/ui/button";
import { hasAdminRole } from "@/lib/auth";
import { requireSession } from "@/lib/session";

export default async function AccountPage() {
  const session = await requireSession();

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
      <header className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandMark />
          {hasAdminRole(session.user.role) ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/admin">Admin dashboard</Link>
            </Button>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold tracking-tight">Account settings</h1>
          <p className="text-sm text-muted-foreground">Manage your profile, security, and active sessions.</p>
        </div>
      </header>
      <ProfileSettings initialName={session.user.name} initialEmail={session.user.email} />
    </main>
  );
}
