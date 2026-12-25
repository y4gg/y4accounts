"use client";

import { useState, useTransition } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { updateProfileAction } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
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
  const initials = initialName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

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
      <SectionHeader>
        <SectionTitle><h2>Profile details</h2></SectionTitle>
        {profileLocked ? <SectionDescription>An administrator has locked profile editing for your account.</SectionDescription> : null}
      </SectionHeader>
      <SectionContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar aria-hidden="true" size="lg">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 wrap-anywhere">
            <p className="font-semibold">{initialName}</p>
            <p className="text-muted-foreground">{initialEmail}</p>
            {!emailVerified ? (
              <Button type="button" variant="link" className="h-auto p-0" disabled={verificationPending} onClick={verifyEmail}>
                {verificationPending ? "Sending…" : "Send verification email"}
              </Button>
            ) : null}
          </div>
        </div>
        <form className="grid gap-4" onSubmit={handleSubmit}>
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
      </SectionContent>
    </Section>
  );
}
