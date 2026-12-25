"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CircleAlert, LockKeyhole, MoreHorizontal, Pencil, Plus, RotateCw, Trash2 } from "lucide-react";

import { registerClientAction, rotateClientSecretAction } from "@/app/account/developer/actions";
import { createApplicationAction, deleteApplicationAction, rotateApplicationSecretAction } from "@/app/admin/actions";
import { ApplicationFormFields } from "@/components/application-form-fields";
import { AdminPageHeading } from "@/components/admin-page-heading";
import { applicationMetadataClassName, applicationRowClassName, ApplicationsList } from "@/components/applications-list";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardDescription } from "@/components/ui/card";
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
import type { ApplicationSummary } from "@/lib/db/schema";

function ApplicationActions({ name, disabled, onEdit, onRotate, onRemove }: {
  name: string;
  disabled: boolean;
  onEdit?: string;
  onRotate?: (trigger: HTMLButtonElement | null) => void;
  onRemove?: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const openingDialog = useRef(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} type="button" variant="ghost" size="icon" className="size-11" aria-label={`Actions for ${name}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
        if (openingDialog.current) event.preventDefault();
        openingDialog.current = false;
      }}>
        {onEdit ? (
          <DropdownMenuItem disabled={disabled} asChild>
            <Link href={onEdit}><Pencil aria-hidden="true" /> Edit application</Link>
          </DropdownMenuItem>
        ) : null}
        {onRotate ? (
          <DropdownMenuItem disabled={disabled} onSelect={() => {
            openingDialog.current = true;
            onRotate(trigger.current);
          }}>
            <RotateCw aria-hidden="true" /> Rotate client secret
          </DropdownMenuItem>
        ) : null}
        {onRemove ? (
          <DropdownMenuItem disabled={disabled} variant="destructive" onSelect={onRemove}>
            <Trash2 aria-hidden="true" /> Remove app
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ApplicationsManager({ applications, compact = false, developer = false }: {
  applications: ApplicationSummary[] | null;
  compact?: boolean;
  developer?: boolean;
}) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [rowDialog, setRowDialog] = useState<{ mode: "rotate"; app: ApplicationSummary } | null>(null);
  const [credentials, setCredentials] = useState<{ clientId: string; clientSecret: string } | null>(null);
  const rowDialogTrigger = useRef<HTMLButtonElement | null>(null);
  const visibleApplications = applications && compact ? applications.slice(0, 4) : applications;
  const ApplicationName = compact || developer ? "h3" : "h2";
  const createAction = developer ? registerClientAction : createApplicationAction;
  const rotating = rowDialog?.mode === "rotate" ? rowDialog.app : null;
  const dialogError = error ? (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null;

  function handleOpenChange(open: boolean) {
    if (isPending) return;
    setError("");
    setCredentials(null);
    if (open) {
      rowDialogTrigger.current = null;
      setRowDialog(null);
      setFeedback(null);
    }
    setIsDialogOpen(open);
  }

  function openRowDialog(app: ApplicationSummary, trigger: HTMLButtonElement | null) {
    setError("");
    setCredentials(null);
    setFeedback(null);
    rowDialogTrigger.current = trigger;
    setRowDialog({ mode: "rotate", app });
    setIsDialogOpen(true);
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const result = await createAction(formData);
        if (!result.ok) return setError(result.error);
        setCredentials(result);
        router.refresh();
      } catch {
        setError("Could not save this application. Try again.");
      }
    });
  }

  function handleRotate() {
    if (!rotating || isPending) return;
    setError("");

    startTransition(async () => {
      try {
        const rotateAction = developer ? rotateClientSecretAction : rotateApplicationSecretAction;
        const result = await rotateAction(rotating.id);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setCredentials(result);
      } catch {
        setError("Could not rotate the client secret. Try again.");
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
      {!compact && !developer ? (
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
      <ApplicationsList
        compact={compact}
        developerAction={developer ? (
          <DialogTrigger asChild>
            <Button type="button" aria-disabled={isPending} className="h-10 px-3 aria-disabled:opacity-50">
              <Plus aria-hidden="true" /> Register client
            </Button>
          </DialogTrigger>
        ) : undefined}
      >
        {visibleApplications === null ? (
          <div className="p-4 sm:p-6">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{developer ? "Clients couldn’t be loaded." : "Applications couldn’t be loaded."} Refresh the page to try again.</AlertDescription>
            </Alert>
          </div>
        ) : visibleApplications.length ? (
          <ul aria-label={developer ? "Registered clients" : "Registered applications"} className="divide-y">
            {visibleApplications.map((app) => (
              <li key={app.id} className={applicationRowClassName}>
                <div className="flex items-start gap-3">
                  <Avatar aria-hidden="true" className="gym-icon-tile mt-1 rounded-md">
                    <AvatarFallback className="rounded-md bg-transparent text-base font-semibold text-inherit">{app.name?.slice(0, 1).toUpperCase() ?? "?"}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <ApplicationName className="text-lg leading-snug font-semibold">{app.name ?? "Unnamed application"}</ApplicationName>
                      <Badge variant={app.disabled ? "outline" : "secondary"}>{app.disabled ? "Inactive" : "Active"}</Badge>
                      {app.restricted ? <Badge variant="outline"><LockKeyhole aria-hidden="true" /> Restricted</Badge> : null}
                    </div>
                    {app.metadata?.description ? (
                      <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{app.metadata.description}</p>
                    ) : null}
                  </div>
                  {!developer || app.canRotateSecret ? (
                    <ApplicationActions
                      name={app.name ?? "unnamed application"}
                      disabled={isPending}
                      onEdit={developer ? undefined : `/admin/applications/${encodeURIComponent(app.id)}`}
                      onRotate={app.canRotateSecret ? (trigger) => openRowDialog(app, trigger) : undefined}
                      onRemove={developer ? undefined : () => handleDelete(app.id)}
                    />
                  ) : null}
                </div>
                <dl className={applicationMetadataClassName}>
                  <div className="space-y-0.5">
                    <dt className="font-semibold text-muted-foreground">Client ID</dt>
                    <dd className="font-mono">{app.clientId}</dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="font-semibold text-muted-foreground">Created</dt>
                    <dd>{app.createdAt?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) ?? "Unknown"}</dd>
                  </div>
                  {!compact ? (
                    <div className="col-span-full space-y-0.5">
                      <dt className="font-semibold text-muted-foreground">Callback URLs</dt>
                      <dd>
                        {app.redirectUris.length ? (
                          <ul className="space-y-1 font-mono">
                            {app.redirectUris.map((uri) => <li key={uri}>{uri}</li>)}
                          </ul>
                        ) : "None"}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-3 px-6 py-6 text-center">
            <CardDescription>{developer ? "No clients registered yet." : "No applications yet."}</CardDescription>
            {compact ? (
              <DialogTrigger asChild>
                <Button type="button" aria-disabled={isPending} className="h-11 gap-2 px-3 text-base aria-disabled:opacity-50">
                  <Plus aria-hidden="true" /> Add your first app
                </Button>
              </DialogTrigger>
            ) : null}
          </div>
        )}
      </ApplicationsList>
      <DialogContent
        showCloseButton={!isPending}
        onCloseAutoFocus={(event) => {
          if (!rowDialogTrigger.current) return;
          event.preventDefault();
          rowDialogTrigger.current.focus();
          rowDialogTrigger.current = null;
        }}
      >
        {credentials ? (
          <>
            <DialogHeader>
              <DialogTitle>{rotating ? "Client secret rotated" : developer ? "Client registered" : "Application registered"}</DialogTitle>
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
        ) : rotating ? (
          <>
            <DialogHeader>
              <DialogTitle>Rotate client secret?</DialogTitle>
              <DialogDescription>
                The current secret for {rotating.name ?? rotating.clientId} will stop working immediately. Update the app with the new secret to resume sign-ins.
              </DialogDescription>
            </DialogHeader>
            {dialogError}
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline" disabled={isPending}>Cancel</Button></DialogClose>
              <Button type="button" variant="destructive" disabled={isPending} onClick={handleRotate}>
                {isPending ? "Rotating…" : "Rotate client secret"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{developer ? "Register an OAuth client" : "Add an application"}</DialogTitle>
              <DialogDescription>
                {developer ? "Use Y4 Accounts sign-in in an application you control." : "Register a y4 app you control."}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="grid gap-4">
              <fieldset disabled={isPending} className="grid gap-4">
                <ApplicationFormFields app={null} developer={developer} />
              </fieldset>
              {dialogError}
              <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline" disabled={isPending}>Cancel</Button></DialogClose>
                <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : developer ? "Register client" : "Create application"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
