"use client";

import Link from "next/link";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function ResetPasswordForm({ token, login, requestReset }: { token: string; login: string; requestReset: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [invalidToken, setInvalidToken] = useState(false);

  async function reset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("password") ?? "");
    if (newPassword !== formData.get("confirm-password")) {
      setError("Enter the same password in both fields.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.resetPassword({ token, newPassword });
      if (error) {
        if (error.code === "INVALID_TOKEN") {
          setInvalidToken(true);
          return;
        }
        setError(error.message || "Could not reset your password. Try again.");
        return;
      }
      window.location.replace(login);
    } catch {
      setError("Could not reset your password. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (invalidToken) {
    return (
      <div className="grid gap-4">
        <Alert variant="destructive"><AlertDescription>This link has expired or already been used.</AlertDescription></Alert>
        <Button asChild className="h-11 w-full text-base font-semibold"><Link href={requestReset}>Request a new reset link</Link></Button>
      </div>
    );
  }

  return (
    <form method="post" className="grid gap-4" onSubmit={reset}>
      <div className="grid gap-2">
        <Label htmlFor="new-password">New password</Label>
        <Input className="h-11 px-3" id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="At least 8 characters" required disabled={pending} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirm-password">Confirm password</Label>
        <Input className="h-11 px-3" id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required disabled={pending} />
      </div>
      {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
      <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={pending}>{pending ? "Resetting password…" : "Reset password"}</Button>
    </form>
  );
}
