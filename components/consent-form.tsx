"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient, followAuthRedirect } from "@/lib/auth-client";

const actionClassName = "h-auto min-h-11 whitespace-normal px-3 py-2 text-base leading-tight font-semibold";

export function ConsentForm() {
  const [pending, setPending] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState(false);

  async function submit(accept: boolean) {
    setPending(accept ? "allow" : "deny");
    setError(false);
    const result = await authClient.oauth2.consent({ accept }).catch(() => null);
    if (followAuthRedirect(result?.data)) return;
    setPending(null);
    setError(true);
  }

  return (
    <div className="grid gap-3">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="text-base">Sign-in could not continue. Return to the app and start sign-in again.</AlertDescription>
        </Alert>
      ) : null}
      <p role="status" className="sr-only">
        {pending === "allow" ? "Signing you in…" : pending === "deny" ? "Returning to the app…" : ""}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className={`${actionClassName} border-input`} disabled={pending !== null} onClick={() => submit(false)}>
          {pending === "deny" ? "Returning…" : "Don’t allow"}
        </Button>
        <Button type="button" className={actionClassName} disabled={pending !== null} onClick={() => submit(true)}>
          {pending === "allow" ? "Signing in…" : "Allow and sign in"}
        </Button>
      </div>
    </div>
  );
}
