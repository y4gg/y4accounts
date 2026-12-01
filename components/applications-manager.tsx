"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, CircleAlert, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { createApplicationAction, deleteApplicationAction, updateApplicationAction } from "@/app/admin/actions";
import { AdminPageHeading } from "@/components/admin-page-heading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { ApplicationSummary } from "@/lib/db/schema";

function ApplicationActions({ name, disabled, onEdit, onRemove }: {
  name: string;
  disabled: boolean;
  onEdit: (trigger: HTMLButtonElement | null) => void;
  onRemove: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const openingEditor = useRef(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
        if (openingEditor.current) event.preventDefault();
        openingEditor.current = false;
      }}>
        <DropdownMenuItem disabled={disabled} onSelect={() => {
          openingEditor.current = true;
          onEdit(trigger.current);
        }}>
          <Pencil aria-hidden="true" /> Edit application
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled} variant="destructive" onSelect={onRemove}>
          <Trash2 aria-hidden="true" /> Remove app
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ApplicationsManager({ applications, compact = false }: { applications: ApplicationSummary[] | null; compact?: boolean }) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [editing, setEditing] = useState<ApplicationSummary | null>(null);
  const [credentials, setCredentials] = useState<{ clientId: string; clientSecret: string } | null>(null);
  const editTrigger = useRef<HTMLButtonElement | null>(null);
  const visibleApplications = applications && compact ? applications.slice(0, 4) : applications;

  function handleOpenChange(open: boolean) {
    if (isPending) return;
    setError("");
    setCredentials(null);
    if (open) {
      editTrigger.current = null;
      setEditing(null);
      setFeedback(null);
    }
    setIsDialogOpen(open);
  }

  function handleEdit(app: ApplicationSummary, trigger: HTMLButtonElement | null) {
    setError("");
    setCredentials(null);
    setFeedback(null);
    editTrigger.current = trigger;
    setEditing(app);
    setIsDialogOpen(true);
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const result = editing ? await updateApplicationAction(editing.id, formData) : await createApplicationAction(formData);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        if ("clientSecret" in result) {
          setCredentials(result);
        } else {
          setIsDialogOpen(false);
          setFeedback({ ok: true, message: "Application updated." });
        }
        router.refresh();
      } catch {
        setError("Could not save this application. Try again.");
      }
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await deleteApplicationAction(id);
        if (!result.ok) {
          setFeedback({ ok: false, message: result.error });
          return;
        }
        router.refresh();
      } catch {
        setFeedback({ ok: false, message: "Could not remove this application. Try again." });
      }
    });
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      {!compact ? (
        <AdminPageHeading
          title="Applications"
          action={(
            <DialogTrigger asChild>
              <Button type="button" aria-disabled={isPending} className="h-10 px-3 aria-disabled:opacity-50">
                <Plus aria-hidden="true" /> Add application
              </Button>
            </DialogTrigger>
          )}
        />
      ) : null}
      {feedback ? (
        <Alert variant={feedback.ok ? "default" : "destructive"} role={feedback.ok ? "status" : "alert"}>
          {!feedback.ok ? <CircleAlert /> : null}
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      ) : null}
      <Card className="gap-4 overflow-hidden py-0">
        {compact ? (
          <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 sm:px-6">
            <CardTitle><h2>Your applications</h2></CardTitle>
            <Button asChild variant="secondary" className="h-10 gap-2 px-3">
              <Link href="/admin/applications">
                Manage all
                <ChevronRight aria-hidden="true" />
              </Link>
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
                {!compact ? <TableHead scope="col">Callback URLs</TableHead> : null}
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
                        <AvatarFallback className="rounded-md font-medium">{app.name?.slice(0, 1).toUpperCase() ?? "?"}</AvatarFallback>
                      </Avatar>
                      <div className="max-w-36 min-w-0 lg:max-w-56">
                        <p className="truncate font-medium" title={app.name ?? undefined}>{app.name ?? "Unnamed application"}</p>
                        <p className="truncate text-xs text-muted-foreground" title={app.metadata?.description}>{app.metadata?.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{app.clientId}</TableCell>
                  {!compact ? (
                    <TableCell className="min-w-40 whitespace-normal break-all font-mono text-xs text-muted-foreground">
                      {app.redirectUris.length ? (
                        <ul className="space-y-1">
                          {app.redirectUris.map((uri) => <li key={uri}>{uri}</li>)}
                        </ul>
                      ) : "—"}
                    </TableCell>
                  ) : null}
                  <TableCell className="text-muted-foreground">
                    {app.createdAt?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={app.disabled ? "outline" : "secondary"}>
                      {app.disabled ? "Inactive" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-4 sm:pr-6">
                    <ApplicationActions
                      name={app.name ?? "unnamed application"}
                      disabled={isPending}
                      onEdit={(trigger) => handleEdit(app, trigger)}
                      onRemove={() => handleDelete(app.id)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="grid justify-items-center gap-3 px-6 py-6 text-center">
            <CardDescription>No applications yet.</CardDescription>
            {compact ? (
              <DialogTrigger asChild>
                <Button type="button" aria-disabled={isPending} className="h-11 gap-2 px-3 text-base aria-disabled:opacity-50">
                  <Plus aria-hidden="true" /> Add your first app
                </Button>
              </DialogTrigger>
            ) : null}
          </div>
        )}
      </Card>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={!isPending}
        onCloseAutoFocus={(event) => {
          if (!editTrigger.current) return;
          event.preventDefault();
          editTrigger.current.focus();
          editTrigger.current = null;
        }}
      >
        {credentials ? (
          <>
            <DialogHeader className="pr-6 text-left">
              <DialogTitle>Application registered</DialogTitle>
              <DialogDescription>Save the client secret in your app’s server environment. It is shown only once.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="new-client-id">Client ID</Label>
                <Input id="new-client-id" className="font-mono" readOnly value={credentials.clientId} onFocus={(event) => event.currentTarget.select()} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-client-secret">Client secret</Label>
                <Input id="new-client-secret" className="font-mono" readOnly value={credentials.clientSecret} onFocus={(event) => event.currentTarget.select()} />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" disabled={isPending}>Done</Button></DialogClose>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="pr-6 text-left">
              <DialogTitle>{editing ? "Edit application" : "Add an application"}</DialogTitle>
              <DialogDescription>
                {editing ? "Update the registration details. Changes apply to new sign-ins." : "Register a y4 app you control."}
              </DialogDescription>
            </DialogHeader>
            <form key={editing?.id ?? "new"} onSubmit={handleSave} className="grid gap-4">
              <fieldset disabled={isPending} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="app-name">Application name</Label>
                  <Input id="app-name" name="name" defaultValue={editing?.name ?? ""} maxLength={120} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="app-description">Description</Label>
                  <Textarea id="app-description" name="description" defaultValue={editing?.metadata?.description ?? ""} placeholder="What is this app for?" className="resize-y" maxLength={1000} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="app-website">Website URL <span className="text-muted-foreground">(optional)</span></Label>
                  <Input id="app-website" name="websiteUrl" type="url" defaultValue={editing?.uri ?? ""} maxLength={2048} placeholder="https://yourapp.com" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="app-callbacks">Callback URLs</Label>
                  <Textarea id="app-callbacks" name="redirectUris" className="font-mono" defaultValue={editing?.redirectUris.join("\n") ?? ""} maxLength={40960} placeholder="https://app.y4.gg/auth/callback" aria-describedby="app-callbacks-help" required={editing?.disabled !== true || editing.redirectUris.length > 0} />
                  <p id="app-callbacks-help" className="text-xs text-muted-foreground">
                    Enter one URL per line. Use <code>*.example.com</code> for one subdomain label or <code>/auth/*</code> for a path prefix.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="app-skip-consent"
                    name="skipConsent"
                    className="mt-0.5"
                    defaultChecked={editing?.skipConsent === true}
                    aria-describedby="app-skip-consent-help"
                  />
                  <div className="grid gap-0.5">
                    <Label htmlFor="app-skip-consent" className="leading-snug">Skip consent screen</Label>
                    <p id="app-skip-consent-help" className="text-xs text-muted-foreground">
                      Let signed-in users continue directly to this app.
                    </p>
                  </div>
                </div>
              </fieldset>
              {error ? (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline" disabled={isPending}>Cancel</Button></DialogClose>
                <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : editing ? "Save changes" : "Create application"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
