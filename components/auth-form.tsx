"use client";

import { useState } from "react";
import { CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";

import { SocialProviderIcon } from "@/components/social-provider-icon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, finishRequiredTwoFactor, finishSignIn, followAuthRedirect } from "@/lib/auth-client";
import { socialAuthErrorURL, socialProviderNames, type SocialProvider } from "@/lib/social-auth";

type AuthMode = "login" | "register";
type SignInStep = "credentials" | "authenticator" | "recovery";
type EmailAction = "code" | "link" | "reset";

const authActionClassName = "h-auto min-h-11 w-full gap-2 px-4 py-2 text-base whitespace-normal";
const emailActions = {
  code: { button: "Send sign-in code", status: "If you have a Y4 account at this address, check your inbox for a six-digit code." },
  link: { button: "Send sign-in link", status: "If you have a Y4 account at this address, check your inbox for a sign-in link." },
  reset: { button: "Send password reset link", status: "If you have a Y4 account at this address, check your inbox for a password reset link." },
};

export function AuthForm({ mode, providers, initialError, oauthSignIn = false, oauthQuery, promptCreate = false, switchingAccount = false, requiredTwoFactor = false }: {
  mode: AuthMode;
  providers: SocialProvider[];
  initialError: string;
  oauthSignIn?: boolean;
  oauthQuery?: string;
  promptCreate?: boolean;
  switchingAccount?: boolean;
  requiredTwoFactor?: boolean;
}) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<SignInStep>(requiredTwoFactor ? "authenticator" : "credentials");
  const [pending, setPending] = useState<"form" | "passkey" | SocialProvider | null>(null);
  const [error, setError] = useState(initialError);
  const [email, setEmail] = useState("");
  const [emailAction, setEmailAction] = useState<EmailAction | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  function chooseEmailAction(action: EmailAction | null) {
    setEmailAction(action);
    setEmailSent(false);
    setError("");
  }

  async function sendEmail(action: EmailAction) {
    setError("");
    setPending("form");
    try {
      const { error } = action === "code"
        ? await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" })
        : action === "link"
          ? await authClient.signIn.magicLink({
            email: email.trim(),
            metadata: { switchingAccount, oauthQuery },
          })
          : await authClient.requestPasswordReset({
            email: email.trim(),
            redirectTo: oauthQuery ? `/reset-password?${oauthQuery}` : "/reset-password",
          });
      if (error) {
        setError(error.status === 429 ? "Too many requests. Wait a moment and try again." : "Could not request an email. Try again.");
      } else {
        setEmailSent(true);
      }
    } catch {
      setError("Could not request an email. Try again.");
    } finally {
      setPending(null);
    }
  }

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
      if (requiredTwoFactor) {
        if (!await finishRequiredTwoFactor(oauthSignIn, data)) setError("Sign-in could not continue. Return to your app and start again.");
        return;
      }
      if (!await finishSignIn(data, oauthSignIn, promptCreate)) setError("Sign-in could not continue. Return to your app and start again.");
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
    const returnTo = isRegister ? "/register" : "/login";
    setPending(provider);
    setError("");
    try {
      const { data, error } = await authClient.signIn.social({
        provider,
        callbackURL: "/",
        errorCallbackURL: socialAuthErrorURL(returnTo, provider, undefined, switchingAccount),
      });
      if (error && "code" in error && error.code === "PROVIDER_NOT_FOUND") {
        window.location.assign(socialAuthErrorURL(returnTo, provider, "oauth_provider_not_found", switchingAccount));
        return;
      }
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
      <form method="post" className="grid gap-5" onSubmit={(event) => {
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
            className="h-11 px-3"
            required
            autoFocus
            disabled={pending !== null}
          />
          <p className="text-sm text-muted-foreground">
            {isRecovery ? "Enter one of the recovery codes you saved." : "Enter the six-digit code from your authenticator app."}
          </p>
        </div>
        {feedback}
        <Button type="submit" className={authActionClassName} disabled={pending !== null}>
          {pending ? "Verifying…" : "Verify and sign in"}
        </Button>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {!requiredTwoFactor ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => {
            setError("");
            setStep("credentials");
          }}>Back to sign in</Button> : null}
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => {
            setError("");
            setStep(isRecovery ? "authenticator" : "recovery");
          }}>{isRecovery ? "Use authenticator code" : "Use a recovery code"}</Button>
        </div>
      </form>
    );
  }

  if (emailAction) {
    const enteringCode = emailAction === "code" && emailSent;
    return (
      <form method="post" className="grid gap-4" onSubmit={(event) => {
        event.preventDefault();
        if (enteringCode) {
          const otp = String(new FormData(event.currentTarget).get("otp") ?? "").trim();
          void authenticate(() => authClient.signIn.emailOtp({ email: email.trim(), otp }));
        } else {
          void sendEmail(emailAction);
        }
      }}>
        {!emailSent ? (
          <div className="grid gap-2">
            <Label htmlFor="email-action-address">Email address</Label>
            <Input className="h-11 px-3" id="email-action-address" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} autoFocus required disabled={pending !== null} />
          </div>
        ) : <p role="status" className="text-sm text-muted-foreground">{emailActions[emailAction].status}</p>}
        {enteringCode ? (
          <div className="grid gap-2">
            <Label htmlFor="email-sign-in-code">Email code</Label>
            <Input className="h-11 px-3" id="email-sign-in-code" name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoFocus required disabled={pending !== null} />
          </div>
        ) : null}
        {feedback}
        {!emailSent || enteringCode ? (
          <Button type="submit" className={authActionClassName} disabled={pending !== null}>
            {pending ? "Working…" : enteringCode ? "Verify and sign in" : emailActions[emailAction].button}
          </Button>
        ) : null}
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => chooseEmailAction(null)}>Back to sign in</Button>
          {emailSent ? (
            <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => void sendEmail(emailAction)}>
              {enteringCode ? "Send a new code" : "Resend link"}
            </Button>
          ) : null}
        </div>
      </form>
    );
  }

  return (
    <form method="post" className="grid gap-4" onSubmit={handleSubmit}>
      {isRegister ? (
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input className="h-11 px-3" id="name" name="name" placeholder="Ada Lovelace" autoComplete="name" required />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input className="h-11 px-3" id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} required />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="password">Password</Label>
          {!isRegister ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => chooseEmailAction("reset")}>Forgot password?</Button> : null}
        </div>
        <div className="relative">
          <Input
            className="h-11 pr-12 pl-3"
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            minLength={8}
            maxLength={128}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-1 right-1 size-9 text-muted-foreground"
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
      <div className="grid gap-2">
        <Button type="submit" disabled={pending !== null} className={authActionClassName}>
          {pending === "form" ? <LoaderCircle className="animate-spin" /> : null}
          {pending === "form" ? "Working…" : isRegister ? "Create account" : "Sign in"}
        </Button>
        {!isRegister ? (
          <Button type="button" variant="secondary" disabled={pending !== null} onClick={signInWithPasskey} className={authActionClassName}>
            {pending === "passkey" ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
            {pending === "passkey" ? "Waiting for your device…" : "Sign in with a passkey"}
          </Button>
        ) : null}
      </div>
      {!isRegister ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => chooseEmailAction("code")}>Email me a code</Button>
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => chooseEmailAction("link")}>Email me a sign-in link</Button>
        </div>
      ) : null}
      {providers.length ? (
        <div className="grid gap-2 border-t pt-4">
          {providers.map((provider) => (
            <Button key={provider} type="button" variant="outline" className={authActionClassName} disabled={pending !== null} onClick={() => void signInWithProvider(provider)}>
              {pending === provider ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <SocialProviderIcon provider={provider} />}
              Continue with {socialProviderNames[provider]}
            </Button>
          ))}
        </div>
      ) : null}
    </form>
  );
}
