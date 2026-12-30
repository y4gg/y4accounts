"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";

import { setPasswordAction } from "@/app/actions";
import { AccountActionDialog } from "@/components/account-action-dialog";
import { PasskeyListSkeleton } from "@/components/account-skeletons";
import { SocialProviderIcon } from "@/components/social-provider-icon";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader, SettingRow } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingStatus } from "@/components/ui/skeleton";
import { authClient, followAuthRedirect } from "@/lib/auth-client";
import { socialAuthErrorURL, socialProviderNames, type SocialProvider } from "@/lib/social-auth";

type ProviderConnection = { id: SocialProvider; connected: boolean };

export function AccountSecurity({ hasPassword, providers, providerError, twoFactorEnabled, twoFactorRequired }: {
  hasPassword: boolean;
  providers: ProviderConnection[];
  providerError: string;
  twoFactorEnabled: boolean;
  twoFactorRequired: boolean;
}) {
  const router = useRouter();
  const [passwordStatus, setPasswordStatus] = useState("");
  const passwordAction = hasPassword ? "Change password" : "Add password";

  return (
    <>
      <Section>
        <SectionHeader title="Security" />
        <div className="segments">
          <SettingRow
            title="Password"
            detail={<span role="status">{passwordStatus || (hasPassword ? "Used with your email address or username" : "Not set")}</span>}
          >
            <AccountActionDialog
              trigger={<Button type="button" variant="outline">{passwordAction}</Button>}
              title={passwordAction}
              description={hasPassword ? "Changing your password signs out your other sessions." : "Add a password to sign in with your email address."}
              pendingLabel="Saving password…"
              onConfirm={async (data) => {
                setPasswordStatus("");
                const newPassword = String(data.get("new-password"));
                if (hasPassword) {
                  const { error } = await authClient.changePassword({
                    currentPassword: String(data.get("current-password")),
                    newPassword,
                    revokeOtherSessions: true,
                  });
                  if (error) return error.message || "Your password could not be changed.";
                } else {
                  const { error } = await setPasswordAction(newPassword);
                  if (error) return error;
                }
                setPasswordStatus(hasPassword ? "Password changed." : "Password added.");
                router.refresh();
              }}
            >
              {hasPassword ? (
                <div className="grid gap-2">
                  <Label htmlFor="current-password">Current password</Label>
                  <Input id="current-password" name="current-password" type="password" autoComplete="current-password" required />
                </div>
              ) : null}
              <div className="grid gap-2">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" name="new-password" type="password" autoComplete="new-password" minLength={8} required />
              </div>
            </AccountActionDialog>
          </SettingRow>
          {hasPassword || twoFactorEnabled ? <TwoFactorSettings enabled={twoFactorEnabled} required={twoFactorRequired} hasPassword={hasPassword} /> : (
          <SettingRow title="Two-factor authentication" detail="Add a password to set up an authenticator app for password sign-in." />
        )}
        </div>
      </Section>
      <PasskeySettings />
      {providers.length ? <ConnectedProviders providers={providers} initialError={providerError} /> : null}
    </>
  );
}

function ConnectedProviders({ providers, initialError }: { providers: ProviderConnection[]; initialError: string }) {
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [error, setError] = useState(initialError);

  async function connect(provider: SocialProvider) {
    setError("");
    setPending(provider);
    try {
      const result = await authClient.linkSocial({
        provider,
        callbackURL: "/account",
        errorCallbackURL: socialAuthErrorURL("/account", provider),
      });
      if (result.error && "code" in result.error && result.error.code === "PROVIDER_NOT_FOUND") {
        window.location.assign(socialAuthErrorURL("/account", provider, "oauth_provider_not_found"));
        return;
      }
      if (result.error && "code" in result.error && result.error.code === "SESSION_NOT_FRESH") {
        setError("Sign out and sign back in before connecting a provider.");
      } else if (result.error || !followAuthRedirect(result.data)) {
        setError(`Could not connect ${socialProviderNames[provider]}. Try again.`);
      }
    } catch {
      setError(`Could not connect ${socialProviderNames[provider]}. Try again.`);
    } finally {
      setPending(null);
    }
  }

  return (
    <Section>
      <SectionHeader title="Connected accounts" description="Sign in to y4 with any account you connect." />
      <ul className="segments">
        {providers.map(({ id, connected }) => (
          <li key={id} className="flex items-center justify-between gap-3 py-3!">
            <span id={`connect-provider-${id}`} className="flex items-center gap-3 font-medium">
              <SocialProviderIcon provider={id} />
              {socialProviderNames[id]}
            </span>
            {connected ? (
              <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-medium text-(color:--success)">
                <Check aria-hidden="true" className="size-4 shrink-0" />
                Connected
              </span>
            ) : (
              <Button type="button" variant="outline" className="w-30" aria-describedby={`connect-provider-${id}`} disabled={pending !== null} onClick={() => void connect(id)}>
                {pending === id ? "Connecting…" : "Connect"}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
    </Section>
  );
}

function PasskeySettings() {
  const { data: passkeys, error: listError, isPending, refetch } = authClient.useListPasskeys();
  const [message, setMessage] = useState("");

  return (
    <Section>
      <SectionHeader title="Passkeys" description="Sign in with your fingerprint, face, or screen lock." action={(
        <AccountActionDialog
          trigger={<Button type="button" variant="outline">Add passkey</Button>}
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
      )} />
      {listError ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p>Passkeys could not be loaded.</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>Retry</Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {isPending && !passkeys ? <div><LoadingStatus>Loading passkeys…</LoadingStatus><PasskeyListSkeleton /></div> : null}
      {passkeys?.length === 0 ? <div className="segments"><p className="flex min-h-17 items-center text-muted-foreground">No passkeys added.</p></div> : null}
      {passkeys?.length ? (
        <ul className="segments">
          {passkeys.map(({ id, name }) => (
            <li key={id} className="flex min-h-17 items-center justify-between gap-3">
              <span className="min-w-0 font-medium wrap-anywhere">{name || "Passkey"}</span>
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
      {message ? <p role="status" className="px-1 text-sm text-muted-foreground">{message}</p> : null}
    </Section>
  );
}

export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const warning = "This permanently deletes your y4 account and signs you out on every device.";

  return (
    <AccountActionDialog
      trigger={(
        <Button type="button" variant="destructive">
          Delete account
        </Button>
      )}
      title="Delete your account?"
      description={hasPassword ? `${warning} Enter your password to confirm.` : warning}
      confirmLabel="Delete account"
      pendingLabel="Deleting account…"
      destructive
      onConfirm={async (data) => {
        const { error } = await authClient.deleteUser(hasPassword ? { password: String(data.get("password")) } : {});
        if (error && "code" in error && error.code === "SESSION_EXPIRED") return "Sign out and sign back in before deleting your account.";
        if (error) return error.message || "Your account could not be deleted.";
        window.location.replace("/login");
      }}
    >
      {hasPassword ? (
        <div className="grid gap-2">
          <Label htmlFor="delete-account-password">Password</Label>
          <Input id="delete-account-password" name="password" type="password" autoComplete="current-password" required />
        </div>
      ) : null}
    </AccountActionDialog>
  );
}
