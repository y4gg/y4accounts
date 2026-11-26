"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AccountActionDialog } from "@/components/account-action-dialog";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function AccountSecurity({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const router = useRouter();
  const [passwordChanged, setPasswordChanged] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Security</h2></CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        <div className="grid gap-3 pb-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium">Password</p>
            <AccountActionDialog
              trigger={<Button type="button" variant="outline" size="sm">Change</Button>}
              title="Change password"
              description="Changing your password signs out your other sessions."
              pendingLabel="Changing password…"
              onConfirm={async (data) => {
                setPasswordChanged(false);
                const { error } = await authClient.changePassword({
                  currentPassword: String(data.get("current-password")),
                  newPassword: String(data.get("new-password")),
                  revokeOtherSessions: true,
                });
                if (error) return error.message || "Your password could not be changed.";
                setPasswordChanged(true);
                router.refresh();
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="current-password">Current password</Label>
                <Input id="current-password" name="current-password" type="password" autoComplete="current-password" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" name="new-password" type="password" autoComplete="new-password" minLength={8} required />
              </div>
            </AccountActionDialog>
          </div>
          {passwordChanged ? <p role="status" className="text-xs text-muted-foreground">Password changed.</p> : null}
        </div>
        <TwoFactorSettings enabled={twoFactorEnabled} />
        <PasskeySettings />
      </CardContent>
    </Card>
  );
}

function PasskeySettings() {
  const { data: passkeys, error: listError, isPending, refetch } = authClient.useListPasskeys();
  const [message, setMessage] = useState("");

  return (
    <div className="grid gap-3 pt-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">Passkeys</p>
          <p className="text-xs text-muted-foreground">Sign in with your device or a security key.</p>
        </div>
        <AccountActionDialog
          trigger={<Button type="button" size="sm" variant="outline">Add passkey</Button>}
          title="Add passkey"
          description="Choose where to save your passkey when your browser prompts you."
          pendingLabel="Waiting for your device…"
          onConfirm={async (data) => {
            setMessage("");
            if (!window.PublicKeyCredential) return "Use a browser and connection that support passkeys.";
            const name = String(data.get("name")).trim();
            const { error } = await authClient.passkey.addPasskey({ name: name || undefined });
            if (error && "code" in error && error.code === "SESSION_NOT_FRESH") {
              return "Sign out and sign back in before adding a passkey.";
            }
            if (error) return error.message || "Your passkey could not be added.";
            setMessage("Passkey added.");
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="passkey-name">Name (optional)</Label>
            <Input id="passkey-name" name="name" placeholder="Work laptop" maxLength={80} />
          </div>
        </AccountActionDialog>
      </div>
      {listError ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p>Passkeys could not be loaded.</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>Retry</Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {isPending && !passkeys ? <p role="status" className="text-xs text-muted-foreground">Loading passkeys…</p> : null}
      {passkeys?.length === 0 ? <p className="text-xs text-muted-foreground">No passkeys added.</p> : null}
      {passkeys?.length ? (
        <ul className="divide-y rounded-md border">
          {passkeys.map(({ id, name }) => (
            <li key={id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 break-words text-sm">{name || "Passkey"}</span>
              <AccountActionDialog
                trigger={<Button type="button" variant="ghost" size="sm" aria-label={`Remove ${name || "passkey"}`}>Remove</Button>}
                title="Remove passkey"
                description={`You won’t be able to sign in with ${name ? `“${name}”` : "this passkey"} after removing it.`}
                pendingLabel="Removing…"
                destructive
                onConfirm={async () => {
                  setMessage("");
                  const { error } = await authClient.passkey.deletePasskey({ id });
                  if (error) return error.message || "Your passkey could not be removed.";
                  setMessage("Passkey removed.");
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p role="status" className="text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}

export function DeleteAccount() {
  return (
    <AccountActionDialog
      trigger={<Button type="button" variant="destructive">Delete account</Button>}
      title="Delete your account?"
      description="This permanently deletes your Y4 account and signs you out on every device. Enter your password to confirm."
      confirmLabel="Delete account"
      pendingLabel="Deleting account…"
      destructive
      onConfirm={async (data) => {
        const { error } = await authClient.deleteUser({ password: String(data.get("password")) });
        if (error) return error.message || "Your account could not be deleted.";
        window.location.replace("/login");
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="delete-account-password">Password</Label>
        <Input id="delete-account-password" name="password" type="password" autoComplete="current-password" required />
      </div>
    </AccountActionDialog>
  );
}
