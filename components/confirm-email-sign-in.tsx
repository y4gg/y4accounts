"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient, finishSignIn } from "@/lib/auth-client";

export function ConfirmEmailSignIn({ token, oauthSignIn, promptCreate }: {
  token: string;
  oauthSignIn: boolean;
  promptCreate: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setPending(true);
    setError("");
    try {
      const { data, error } = await authClient.$fetch<{ token?: string; redirect?: boolean; url?: string }>("/magic-link/confirm", {
        method: "POST",
        body: { token },
      });
      if (error) {
        setError(error.status === 429 ? "Too many attempts. Wait a moment and try again." : error.message || "Sign-in could not be completed. Request a new link.");
        return;
      }
      if (!await finishSignIn(data, oauthSignIn, promptCreate)) setError("Sign-in could not continue. Return to your app and start again.");
    } catch {
      setError("Could not sign in. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-4">
      {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
      <Button type="button" className="h-11 w-full text-base font-semibold" disabled={pending} onClick={() => void confirm()}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </div>
  );
}
