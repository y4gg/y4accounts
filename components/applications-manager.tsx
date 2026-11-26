"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert, MoreHorizontal, Plus, Trash2 } from "lucide-react";

import { createApplicationAction, deleteApplicationAction } from "@/app/admin/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { Application } from "@/lib/db/schema";

export function ApplicationsManager({ applications, compact = false }: { applications: Application[] | null; compact?: boolean }) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const visibleApplications = applications && compact ? applications.slice(0, 4) : applications;

  function handleOpenChange(open: boolean) {
    if (open && isPending) return;
    if (open) setError("");
    setIsDialogOpen(open);
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await createApplicationAction(formData);
      if (!result.ok) {
        setError(result.error ?? "Could not create application.");
        return;
      }
      setIsDialogOpen(false);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteApplicationAction(id);
      router.refresh();
    });
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      {!compact ? (
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight">Applications</h1>
            <p className="text-sm text-muted-foreground">Connect your products to the Y4 Accounts identity layer.</p>
          </div>
          <DialogTrigger asChild>
            <Button type="button" aria-disabled={isPending} className="aria-disabled:opacity-50">
              <Plus /> Add application
            </Button>
          </DialogTrigger>
        </header>
      ) : null}
      <Card className="gap-4 overflow-hidden py-0">
        {compact ? (
          <CardHeader className="flex items-center justify-between px-4 pt-4 sm:px-6">
            <CardTitle><h2>Your applications</h2></CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/applications">Manage all</Link>
            </Button>
          </CardHeader>
        ) : null}
        {visibleApplications === null ? (
          <div className="p-4 sm:p-6">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>Applications couldn’t be loaded. Refresh the page to try again.</AlertDescription>
            </Alert>
          </div>
        ) : visibleApplications.length ? (
          <Table className="min-w-[36rem]">
            <TableCaption className="sr-only">Registered applications</TableCaption>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead scope="col" className="h-10 pl-4 sm:pl-6">Application</TableHead>
                <TableHead scope="col">Client ID</TableHead>
                <TableHead scope="col">Created</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleApplications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="py-3 pl-4 sm:pl-6">
                    <div className="flex items-center gap-3">
                      <Avatar aria-hidden="true" className="rounded-md">
                        <AvatarFallback className="rounded-md font-medium">{app.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="max-w-36 min-w-0 lg:max-w-56">
                        <p className="truncate font-medium" title={app.name}>{app.name}</p>
                        <p className="truncate text-xs text-muted-foreground" title={app.description}>{app.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{app.clientId}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {app.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                  </TableCell>
                  <TableCell>
                    <Badge variant={app.status === "paused" ? "outline" : "secondary"}>
                      {app.status === "paused" ? "Paused" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-4 sm:pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${app.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem disabled={isPending} variant="destructive" onSelect={() => handleDelete(app.id)}>
                          <Trash2 /> Remove app
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="grid justify-items-center gap-3 px-6 py-10 text-center">
            <CardDescription>No applications yet.</CardDescription>
            {compact ? (
              <DialogTrigger asChild>
                <Button type="button" variant="outline" aria-disabled={isPending} className="aria-disabled:opacity-50">
                  <Plus /> Add your first app
                </Button>
              </DialogTrigger>
            ) : null}
          </div>
        )}
      </Card>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Add an application</DialogTitle>
          <DialogDescription>Give your app an identity and Y4 will issue its client credentials.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="app-name">Application name</Label>
            <Input id="app-name" name="name" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="app-description">Description</Label>
            <Textarea id="app-description" name="description" placeholder="What is this app for?" className="resize-y" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="app-website">Website URL <span className="text-muted-foreground">(optional)</span></Label>
            <Input id="app-website" name="websiteUrl" type="url" placeholder="https://yourapp.com" />
          </div>
          {error ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit" disabled={isPending}>{isPending ? "Creating…" : "Create application"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
