import Link from "next/link";
import { ArrowLeft, Check, Terminal } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminSession } from "@/lib/session";

export default async function DocsPage() {
  await requireAdminSession();

  return (
    <AppShell active="docs" isAdmin>
      <header className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Connect an app</h1>
        <p className="text-sm text-muted-foreground">Give your product a secure identity layer in a few minutes.</p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle><h2>Quick start</h2></CardTitle>
            <CardDescription>Install the Y4 SDK and point your app at the application credentials from your dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="divide-y">
              <li className="flex items-center gap-3 pb-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Check aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Create an application</p>
                  <p className="text-xs text-muted-foreground">Generate client credentials in Applications.</p>
                </div>
              </li>
              <li className="flex items-center gap-3 pt-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Terminal aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Install the SDK</p>
                  <p className="text-xs text-muted-foreground">Use the package for your framework.</p>
                </div>
              </li>
            </ol>
            <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3 text-sm"><code>bun add @y4/accounts</code></pre>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle><h2>Need a hand?</h2></CardTitle>
            <CardDescription>Read the integration guide or reach out to the team behind Y4.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild><Link href="/admin">View your applications</Link></Button>
            <Button asChild variant="outline">
              <Link href="/dashboard"><ArrowLeft /> Back to overview</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
