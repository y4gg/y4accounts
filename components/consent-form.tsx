"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient, followAuthRedirect } from "@/lib/auth-client";

export function ConsentForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function submit(accept: boolean) {
    setPending(true);
    setError(false);
    const { data } = await authClient.oauth2.consent({ accept });
    if (followAuthRedirect(data)) return;
    setPending(false);
    setError(true);
  }

  return (
    <div className="mt-6 grid gap-3">
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>Sign-in could not continue. Return to your app and start again.</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" size="lg" variant="outline" disabled={pending} onClick={() => submit(false)}>Cancel</Button>
        <Button type="button" size="lg" disabled={pending} onClick={() => submit(true)}>Allow</Button>
      </div>
    </div>
  );
}
