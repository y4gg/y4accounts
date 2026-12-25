"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { updateApplicationAction } from "@/app/admin/actions";
import { ApplicationFormFields } from "@/components/application-form-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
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
      <div>
        <Section>
          <SectionHeader>
            <SectionTitle><h2>Registration</h2></SectionTitle>
            <SectionDescription>Update the registration details. Changes apply to new sign-ins.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <form id="admin-application-settings" className="grid gap-4" onSubmit={submit}>
              <fieldset disabled={pending} className="grid min-w-0 gap-4">
                <ApplicationFormFields app={application} />
              </fieldset>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => router.push("/admin/applications")}>Cancel</Button>
              </div>
            </form>
          </SectionContent>
        </Section>
        <Section>
          <SectionHeader>
            <SectionTitle><h2>Application details</h2></SectionTitle>
          </SectionHeader>
          <SectionContent>
            <dl className="grid gap-3 text-sm">
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Client ID</dt>
                <dd className="min-w-0 wrap-anywhere font-mono">{application.clientId}</dd>
              </div>
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Created</dt>
                <dd>{application.createdAt ? dateFormat.format(application.createdAt) : "Unknown"}</dd>
              </div>
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Sign-in access</dt>
                <dd>{application.restricted ? "Restricted accounts" : "All Y4 accounts"}</dd>
              </div>
            </dl>
          </SectionContent>
        </Section>
      </div>
    </div>
  );
}
