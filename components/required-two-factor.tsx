"use client";

import { useState } from "react";

import { AuthForm } from "@/components/auth-form";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient, finishRequiredTwoFactor } from "@/lib/auth-client";

export function RequiredTwoFactor({ enrolled, verified, hasPassword, oauthSignIn }: {
  enrolled: boolean;
  verified: boolean;
  hasPassword: boolean;
  oauthSignIn: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function continueSignIn() {
    setError("");
    setPending(true);
    try {
      if (await finishRequiredTwoFactor(oauthSignIn)) return;
    } catch {
      // The signed request may have expired while setup was in progress.
    }
    setError("Sign-in could not continue. Return to your app and start again.");
    setPending(false);
  }

  async function signOut() {
    setError("");
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        window.location.assign("/login");
        return;
      }
    } catch {
      // Keep the challenge available if sign-out fails.
    }
    setError("Could not sign out. Try again.");
    setPending(false);
  }

  return (
    <div className="grid gap-4">
      {verified ? (
        <Button type="button" size="lg" disabled={pending} onClick={() => void continueSignIn()}>Continue to your app</Button>
      ) : enrolled ? (
        <AuthForm mode="login" providers={[]} initialError="" requiredTwoFactor oauthSignIn={oauthSignIn} />
      ) : (
        <div className="rounded-md bg-tonal-subtle px-5 py-2">
          <TwoFactorSettings enabled={false} required hasPassword={hasPassword} onEnrollmentComplete={(data) => finishRequiredTwoFactor(oauthSignIn, data)} />
        </div>
      )}
      {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
      <Button type="button" variant="link" className="h-auto justify-self-start p-0" disabled={pending} onClick={() => void signOut()}>Sign out</Button>
    </div>
  );
}
