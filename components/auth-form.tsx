"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";

import { SocialProviderIcon } from "@/components/social-provider-icon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, followAuthRedirect } from "@/lib/auth-client";
import { socialProviderNames, type SocialProvider } from "@/lib/social-auth";

type AuthMode = "login" | "register";
type SignInStep = "credentials" | "authenticator" | "recovery";

export function AuthForm({ mode, providers, initialError, oauthSignIn = false, promptCreate = false }: {
  mode: AuthMode;
  providers: SocialProvider[];
  initialError: string;
  oauthSignIn?: boolean;
  promptCreate?: boolean;
}) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<SignInStep>("credentials");
  const [pending, setPending] = useState<"form" | "passkey" | SocialProvider | null>(null);
  const [error, setError] = useState(initialError);

  async function authenticate(
    request: () => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>,
    source: "form" | "passkey" = "form",
  ) {
    setError("");
    setPending(source);
    try {
      const { data, error } = await request();
      if (error) {
        setError(error.code === "INVALID_TWO_FACTOR_COOKIE"
          ? "This sign-in attempt expired. Go back and sign in again."
          : error.message || "Sign-in could not be completed. Try again.");
        return;
      }
      if (data && typeof data === "object" && "twoFactorRedirect" in data && data.twoFactorRedirect) {
        setStep("authenticator");
        return;
      }
      if (oauthSignIn) {
        const continuation = promptCreate ? await authClient.oauth2.continue({ created: true }) : { data };
        if (followAuthRedirect(continuation.data)) return;
        setError("Sign-in could not continue. Return to your app and start again.");
        return;
      }
      window.location.assign("/");
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setPending(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");
    const rememberMe = formData.has("remember");

    await authenticate(() => isRegister
      ? authClient.signUp.email({ name, email, password, callbackURL: "/" })
      : authClient.signIn.email({ email, password, rememberMe, callbackURL: "/" }));
  }

  function signInWithPasskey() {
    if (!window.PublicKeyCredential) {
      setError("Use a browser and connection that support passkeys.");
      return;
    }
    void authenticate(() => authClient.signIn.passkey(), "passkey");
  }

  async function signInWithProvider(provider: SocialProvider) {
    const fallback = `Could not continue with ${socialProviderNames[provider]}. Try again.`;
    setPending(provider);
    setError("");
    try {
      const { data, error } = await authClient.signIn.social({
        provider,
        callbackURL: "/",
        errorCallbackURL: isRegister ? "/register" : "/login",
      });
      if (error || !followAuthRedirect(data)) setError(error?.status === 429 ? "Too many sign-in attempts. Wait a moment and try again." : fallback);
    } catch {
      setError(fallback);
    } finally {
      setPending(null);
    }
  }

  const feedback = error ? (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null;

  if (step !== "credentials") {
    const isRecovery = step === "recovery";

    return (
      <form className="grid gap-5" onSubmit={(event) => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
        void authenticate(() => isRecovery
          ? authClient.twoFactor.verifyBackupCode({ code })
          : authClient.twoFactor.verifyTotp({ code }));
      }}>
        <div className="grid gap-2">
          <Label htmlFor="sign-in-code">{isRecovery ? "Recovery code" : "Authenticator code"}</Label>
          <Input
            key={step}
            id="sign-in-code"
            name="code"
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            inputMode={isRecovery ? "text" : "numeric"}
            pattern={isRecovery ? undefined : "[0-9]{6}"}
            maxLength={isRecovery ? undefined : 6}
            required
            autoFocus
            disabled={pending !== null}
          />
          <p className="text-xs text-muted-foreground">
            {isRecovery ? "Enter one of the recovery codes you saved." : "Enter the six-digit code from your authenticator app."}
          </p>
        </div>
        {feedback}
        <Button type="submit" disabled={pending !== null}>{pending ? "Verifying…" : "Verify and sign in"}</Button>
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => {
            setError("");
            setStep("credentials");
          }}>Back to sign in</Button>
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => {
            setError("");
            setStep(isRecovery ? "authenticator" : "recovery");
          }}>{isRecovery ? "Use authenticator code" : "Use a recovery code"}</Button>
        </div>
      </form>
    );
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      {isRegister ? (
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" placeholder="Ada Lovelace" autoComplete="name" required />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          {!isRegister ? (
            <Link className="text-xs underline-offset-4 hover:underline" href="/login?forgot=true">
              Forgot password?
            </Link>
          ) : null}
        </div>
        <div className="relative">
          <Input
            className="pr-11"
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            minLength={8}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-0.5 right-0.5 text-muted-foreground"
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </div>
      {!isRegister ? (
        <div className="flex items-center gap-2">
          <Checkbox id="remember" name="remember" />
          <Label htmlFor="remember" className="font-normal">Keep me signed in</Label>
        </div>
      ) : null}
      {feedback}
      <Button type="submit" disabled={pending !== null} className="w-full">
        {pending === "form" ? <LoaderCircle className="animate-spin" /> : null}
        {pending === "form" ? "Working…" : isRegister ? "Create account" : "Sign in"}
      </Button>
      {!isRegister ? (
        <Button type="button" variant="outline" disabled={pending !== null} onClick={signInWithPasskey} className="w-full">
          {pending === "passkey" ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
          {pending === "passkey" ? "Waiting for your device…" : "Sign in with a passkey"}
        </Button>
      ) : null}
      {providers.length ? (
        <div className="grid gap-2 border-t pt-4">
          {providers.map((provider) => (
            <Button key={provider} type="button" variant="outline" disabled={pending !== null} onClick={() => void signInWithProvider(provider)}>
              {pending === provider ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <SocialProviderIcon provider={provider} />}
              Continue with {socialProviderNames[provider]}
            </Button>
          ))}
        </div>
      ) : null}
    </form>
  );
}
