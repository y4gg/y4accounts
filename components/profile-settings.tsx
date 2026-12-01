"use client";

import { useState, useTransition } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { updateProfileAction } from "@/app/actions";
import { AccountSecurity, DeleteAccount } from "@/components/account-security";
import { AccountSessions, type AccountSession } from "@/components/account-sessions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import type { SocialProvider } from "@/lib/social-auth";

export function ProfileSettings({ initialName, initialEmail, emailVerified, profileLocked, hasPassword, providers, providerError, twoFactorEnabled, twoFactorRequired, sessions }: {
  initialName: string;
  initialEmail: string;
  emailVerified: boolean;
  profileLocked: boolean;
  hasPassword: boolean;
  providers: { id: SocialProvider; connected: boolean }[];
  providerError: string;
  twoFactorEnabled: boolean;
  twoFactorRequired: boolean;
  sessions: AccountSession[];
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
          : { ok: true, message: "Check your inbox for a verification link." });
      } catch {
        setFeedback({ ok: false, message: "Could not send a verification email. Try again." });
      }
    });
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,1fr)]">
      <div className="grid gap-4">
        <Card className="gap-4">
          <CardHeader>
            <CardTitle><h2>Profile details</h2></CardTitle>
            {profileLocked ? <CardDescription>An administrator has locked profile editing for your account.</CardDescription> : null}
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar aria-hidden="true" size="lg">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 text-sm">
                <p className="break-words font-medium">{initialName}</p>
                <p className="text-muted-foreground">Personal account</p>
              </div>
            </div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
              <div className="grid gap-2">
                <Label htmlFor="profile-name">Full name</Label>
                <Input id="profile-name" name="name" autoComplete="name" defaultValue={initialName} maxLength={200} required disabled={profileLocked} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-email">Email address</Label>
                <Input id="profile-email" type="email" defaultValue={initialEmail} disabled />
                {!emailVerified ? (
                  <Button type="button" variant="link" className="h-auto justify-self-start p-0" disabled={verificationPending} onClick={verifyEmail}>
                    {verificationPending ? "Sending…" : "Send verification email"}
                  </Button>
                ) : null}
              </div>
              {feedback ? (
                <Alert className="col-span-full" role={feedback.ok ? "status" : "alert"} variant={feedback.ok ? "default" : "destructive"}>
                  {feedback.ok ? <CircleCheck /> : <CircleAlert />}
                  <AlertDescription>{feedback.message}</AlertDescription>
                </Alert>
              ) : null}
              {!profileLocked ? <div className="col-span-full flex justify-end">
                <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save changes"}</Button>
              </div> : null}
            </form>
          </CardContent>
        </Card>
        <AccountSecurity hasPassword={hasPassword} providers={providers} providerError={providerError} twoFactorEnabled={twoFactorEnabled} twoFactorRequired={twoFactorRequired} />
      </div>
      <div className="grid gap-4">
        <AccountSessions sessions={sessions} />
        <Card>
          <CardHeader>
            <CardTitle><h2>Danger zone</h2></CardTitle>
            <CardDescription>Delete your identity and all account data.</CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteAccount hasPassword={hasPassword} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
