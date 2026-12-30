"use client";

import { useState, useTransition } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { updateProfileAction } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader, SettingRow } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UsernameField } from "@/components/username-field";
import { authClient } from "@/lib/auth-client";
import { usernameLockedMessage } from "@/lib/usernames";

export function ProfileSettings({ initialName, initialUsername, initialEmail, emailVerified, profileLocked, usernameLocked }: {
  initialName: string;
  initialUsername: string;
  initialEmail: string;
  emailVerified: boolean;
  profileLocked: boolean;
  usernameLocked: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [verificationPending, startVerification] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await updateProfileAction(formData);
      setFeedback({
        ok: result.ok,
        message: result.ok ? "Changes saved." : (result.error ?? "Changes could not be saved."),
      });
    });
  }

  function verifyEmail() {
    setFeedback(null);
    startVerification(async () => {
      try {
        const { error } = await authClient.sendVerificationEmail({ email: initialEmail, callbackURL: "/account" });
        setFeedback(error
          ? { ok: false, message: error.message || "Could not send a verification email. Try again." }
          : { ok: true, message: `A verification link is on its way to ${initialEmail}. Check your inbox and spam folder.` });
      } catch {
        setFeedback({ ok: false, message: "Could not send a verification email. Try again." });
      }
    });
  }

  return (
    <Section>
      <SectionHeader title="Profile" description={profileLocked ? "An administrator has locked profile editing for your account." : undefined} />
      <div className="segments">
        {!emailVerified ? (
          <SettingRow title="Verify your email" detail={`We’ll send a link to ${initialEmail}.`}>
            <Button type="button" variant="secondary" disabled={verificationPending} onClick={verifyEmail}>
              {verificationPending ? "Sending…" : "Send verification email"}
            </Button>
          </SettingRow>
        ) : null}
        <form className="grid gap-5 py-5!" onSubmit={handleSubmit}>
          <div className="grid items-start gap-5 @xl/page:grid-cols-2 @xl/page:gap-4">
            <div className="grid gap-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input id="profile-name" name="name" autoComplete="name" defaultValue={initialName} maxLength={200} required disabled={profileLocked} />
            </div>
            <UsernameField
              id="profile-username"
              key={initialUsername}
              defaultValue={initialUsername}
              disabled={profileLocked || usernameLocked}
              description={usernameLocked ? usernameLockedMessage : undefined}
            />
          </div>
          {feedback ? (
            <Alert role={feedback.ok ? "status" : "alert"} variant={feedback.ok ? "default" : "destructive"}>
              {feedback.ok ? <CircleCheck /> : <CircleAlert />}
              <AlertDescription>{feedback.message}</AlertDescription>
            </Alert>
          ) : null}
          {!profileLocked ? (
            <Button className="justify-self-start" type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Save changes"}
            </Button>
          ) : null}
        </form>
      </div>
    </Section>
  );
}
