"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { updateApplicationAction } from "@/app/admin/actions";
import { ApplicationFormFields } from "@/components/application-form-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApplicationSummary } from "@/lib/db/schema";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function AdminApplicationSettings({ application }: { application: ApplicationSummary }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const result = await updateApplicationAction(application.id, data);
        if (!result.ok) {
          setFeedback({ message: result.error, error: true });
          return;
        }
        setFeedback({ message: "Application saved.", error: false });
        router.refresh();
      } catch {
        setFeedback({ message: "Could not save your changes. Try again.", error: true });
      }
    });
  }

  return (
    <div className="grid gap-4">
      {feedback ? (
        <Alert role={feedback.error ? "alert" : "status"} variant={feedback.error ? "destructive" : "default"}>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle><h2>Registration</h2></CardTitle>
            <CardDescription>Update the registration details. Changes apply to new sign-ins.</CardDescription>
          </CardHeader>
          <CardContent>
            <form id="admin-application-settings" className="grid gap-4" onSubmit={submit}>
              <fieldset disabled={pending} className="grid min-w-0 gap-4">
                <ApplicationFormFields app={application} />
              </fieldset>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => router.push("/admin/applications")}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle><h2>Application details</h2></CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              <div className="flex min-w-0 justify-between gap-4">
                <dt className="text-muted-foreground">Client ID</dt>
                <dd className="min-w-0 wrap-anywhere text-right font-mono">{application.clientId}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Created</dt>
                <dd>{application.createdAt ? dateFormat.format(application.createdAt) : "Unknown"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Sign-in access</dt>
                <dd>{application.restricted ? "Restricted accounts" : "All Y4 accounts"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
