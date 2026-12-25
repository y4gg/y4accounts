"use client";

import { useState } from "react";
import { CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle, Mail } from "lucide-react";

import { SocialProviderIcon } from "@/components/social-provider-icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UsernameField } from "@/components/username-field";
import { authClient, finishRequiredTwoFactor, finishSignIn, followAuthRedirect } from "@/lib/auth-client";
import { socialAuthErrorURL, socialProviderNames, type SocialProvider } from "@/lib/social-auth";

type AuthMode = "login" | "register";
type EmailAction = "code" | "link" | "reset";
type AuthStep = "identifier" | "credentials" | EmailAction | "authenticator" | "recovery";

const authActionClassName = "h-auto min-h-12 w-full py-2 whitespace-normal";
const stepClassName = "animate-in fade-in-0 slide-in-from-right-3 duration-200";
const codeInputClassName = "h-14 text-center text-2xl font-medium tracking-[0.35em]";
const emailActions = {
  code: { button: "Send sign-in code", message: "If this address is linked to a Y4 account, a six-digit sign-in code is on its way." },
  link: { button: "Send sign-in link", message: "If this address is linked to a Y4 account, a sign-in link is on its way." },
  reset: { button: "Send password reset link", message: "If this address is linked to a Y4 account, a password reset link is on its way." },
};

export function AuthForm({ mode, providers, initialError, startWithPasswordReset = false, oauthSignIn = false, oauthQuery, promptCreate = false, switchingAccount = false, requiredTwoFactor = false }: {
  mode: AuthMode;
  providers: SocialProvider[];
  initialError: string;
  startWithPasswordReset?: boolean;
  oauthSignIn?: boolean;
  oauthQuery?: string;
  promptCreate?: boolean;
  switchingAccount?: boolean;
  requiredTwoFactor?: boolean;
}) {
  const isRegister = mode === "register";
  const firstStep = isRegister ? "credentials" : "identifier";
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<AuthStep>(requiredTwoFactor ? "authenticator" : startWithPasswordReset ? "reset" : firstStep);
  const [pending, setPending] = useState<"email" | "form" | "passkey" | SocialProvider | null>(null);
  const [error, setError] = useState(initialError);
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [emailRequested, setEmailRequested] = useState(false);

  function goToStep(nextStep: AuthStep) {
    setStep(nextStep);
    setShowPassword(false);
    setEmailRequested(false);
    setError("");
  }

  async function sendEmail(action: EmailAction, address = email) {
    const recipient = address.trim();
    setEmail(recipient);
    setError("");
    setPending("email");
    const resetQuery = switchingAccount ? "switch=true" : oauthQuery;
    try {
      const { error } = action === "code"
        ? await authClient.emailOtp.sendVerificationOtp({ email: recipient, type: "sign-in" })
        : action === "link"
          ? await authClient.signIn.magicLink({
            email: recipient,
            metadata: { switchingAccount, oauthQuery },
          })
          : await authClient.requestPasswordReset({
            email: recipient,
            redirectTo: resetQuery ? `/reset-password?${resetQuery}` : "/reset-password",
          });
      if (error) {
        setError(error.status === 429 ? "Too many email requests. Please try again later." : "Could not request an email. Try again.");
      } else {
        setEmailRequested(true);
      }
    } catch {
      setError("Could not request an email. Try again.");
    } finally {
      setPending(null);
    }
  }

  function requestEmailSignIn(action: "code" | "link") {
    goToStep(action);
    void sendEmail(action);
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
        goToStep("authenticator");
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
    if (pending !== null) return;
    const formData = new FormData(event.currentTarget);
    const submittedIdentifier = String(formData.get("identifier") ?? "").trim();
    if (step === "identifier") {
      if (!submittedIdentifier) {
        setError("Enter your email address or username.");
        return;
      }
      setIdentifier(submittedIdentifier);
      setEmail(submittedIdentifier.includes("@") ? submittedIdentifier : "");
      goToStep("credentials");
      return;
    }
    const password = String(formData.get("password") ?? "");
    const rememberMe = formData.has("remember");

    if (isRegister) {
      const name = String(formData.get("name") ?? "");
      const email = String(formData.get("email") ?? "").trim();
      const username = String(formData.get("username") ?? "").trim();
      await authenticate(() => authClient.signUp.email({ name, email, username, password, callbackURL: "/" }));
      return;
    }

    await authenticate(() => submittedIdentifier.includes("@")
      ? authClient.signIn.email({ email: submittedIdentifier, password, rememberMe, callbackURL: "/" })
      : authClient.signIn.username({ username: submittedIdentifier, password, rememberMe, callbackURL: "/" }));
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

  if (step === "authenticator" || step === "recovery") {
    const isRecovery = step === "recovery";

    return (
      <form key={step} method="post" className={`grid gap-5 ${stepClassName}`} onSubmit={(event) => {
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
            className={isRecovery ? undefined : codeInputClassName}
            required
            autoFocus
            disabled={pending !== null}
          />
          {isRecovery ? (
            <p className="text-sm text-muted-foreground">Enter one of the recovery codes you saved.</p>
          ) : null}
        </div>
        {feedback}
        <Button type="submit" className={authActionClassName} disabled={pending !== null}>
          {pending ? "Verifying…" : "Verify and sign in"}
        </Button>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {!requiredTwoFactor ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep(firstStep)}>Back to sign in</Button> : null}
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep(isRecovery ? "authenticator" : "recovery")}>
            {isRecovery ? "Use authenticator code" : "Use a recovery code"}
          </Button>
        </div>
      </form>
    );
  }

  const enteringIdentifier = step === "identifier";
  const resettingPassword = step === "reset";
  const editingEmail = isRegister || (resettingPassword && !emailRequested);
  const emailField = (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="email">Email address</Label>
        {!editingEmail ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep(resettingPassword ? "reset" : "identifier")}>Change email</Button> : null}
      </div>
      <Input
        key={editingEmail ? "editable-email" : "selected-email"}
        id="email"
        name="email"
        type="email"
        placeholder="you@company.com"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.currentTarget.value)}
        readOnly={!editingEmail || pending === "email"}
        autoFocus={resettingPassword && editingEmail}
        required
      />
    </div>
  );

  if (step === "code" || step === "link" || step === "reset") {
    const emailAction = step;
    const enteringCode = emailAction === "code" && emailRequested;
    const emailSubmitLabel = pending === "email" ? "Sending email…" : emailActions[emailAction].button;
    const codeSubmitLabel = pending === "form" ? "Verifying…" : "Verify and sign in";
    return (
      <form key={step} method="post" className={`grid gap-5 ${stepClassName}`} onSubmit={(event) => {
        event.preventDefault();
        if (pending !== null) return;
        const formData = new FormData(event.currentTarget);
        if (enteringCode) {
          const otp = String(formData.get("otp") ?? "").trim();
          void authenticate(() => authClient.signIn.emailOtp({ email: email.trim(), otp }));
        } else if (!emailRequested) {
          void sendEmail(emailAction, String(formData.get("email") ?? ""));
        }
      }}>
        {emailField}
        <Alert role="status" className={emailRequested ? undefined : "sr-only"}>
          {emailRequested ? (
            <>
              <Mail aria-hidden="true" />
              <AlertTitle>Check your email</AlertTitle>
              <AlertDescription>{emailActions[emailAction].message} Check your spam folder if it doesn’t arrive.</AlertDescription>
            </>
          ) : null}
        </Alert>
        {enteringCode ? (
          <div className="grid gap-2">
            <Label htmlFor="email-sign-in-code">Email code</Label>
            <Input className={codeInputClassName} id="email-sign-in-code" name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoFocus required disabled={pending !== null} />
          </div>
        ) : null}
        {feedback}
        {!emailRequested || enteringCode ? (
          <Button type="submit" className={authActionClassName} disabled={pending !== null}>
            {enteringCode ? codeSubmitLabel : emailSubmitLabel}
          </Button>
        ) : null}
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep(resettingPassword ? "identifier" : "credentials")}>
            {resettingPassword ? "Back to sign in" : "Back to password"}
          </Button>
          {emailRequested ? (
            <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => void sendEmail(emailAction)}>
              {pending === "email" ? "Sending email…" : enteringCode ? "Send a new code" : "Resend link"}
            </Button>
          ) : null}
        </div>
      </form>
    );
  }

  const submitLabel = isRegister ? "Create account" : enteringIdentifier ? "Continue" : "Sign in";

  return (
    <form key={step} method="post" className={`grid gap-5 ${stepClassName}`} onSubmit={handleSubmit}>
      {isRegister ? (
        <>
          <div className="grid gap-2">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" name="name" placeholder="Ada Lovelace" autoComplete="name" required />
          </div>
          {emailField}
          <UsernameField id="register-username" />
        </>
      ) : (
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="sign-in-identifier">Email address or username</Label>
            {!enteringIdentifier ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep("identifier")}>Change</Button> : null}
          </div>
          <Input
            key={enteringIdentifier ? "editable-identifier" : "selected-identifier"}
            id="sign-in-identifier"
            name="identifier"
            type={identifier.includes("@") ? "email" : "text"}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={identifier}
            onChange={(event) => setIdentifier(event.currentTarget.value)}
            readOnly={!enteringIdentifier}
            autoFocus={enteringIdentifier && identifier !== ""}
            required
          />
        </div>
      )}
      {!enteringIdentifier ? (
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            {!isRegister ? <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => goToStep("reset")}>Forgot password?</Button> : null}
          </div>
          <div className="relative">
            <Input
              className="pr-13"
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
              minLength={8}
              maxLength={128}
              autoComplete={isRegister ? "new-password" : "current-password"}
              autoFocus={!isRegister}
              required
            />
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute top-1.5 right-1.5 size-9 text-muted-foreground"
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </div>
      ) : null}
      {!isRegister && !enteringIdentifier ? (
        <div className="flex items-center gap-2">
          <Checkbox id="remember" name="remember" />
          <Label htmlFor="remember" className="font-normal">Keep me signed in</Label>
        </div>
      ) : null}
      {feedback}
      <div className="grid gap-2">
        <Button type="submit" disabled={pending !== null} className={authActionClassName}>
          {pending === "form" ? <LoaderCircle className="animate-spin" /> : null}
          {pending === "form" ? "Working…" : submitLabel}
        </Button>
        {enteringIdentifier ? (
          <Button type="button" variant="secondary" disabled={pending !== null} onClick={signInWithPasskey} className={authActionClassName}>
            {pending === "passkey" ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
            {pending === "passkey" ? "Waiting for your device…" : "Sign in with a passkey"}
          </Button>
        ) : null}
      </div>
      {enteringIdentifier ? (
        <Button type="button" variant="link" className="h-auto justify-self-start p-0" disabled={pending !== null} onClick={() => {
          setEmail(identifier.includes("@") ? identifier.trim() : "");
          goToStep("reset");
        }}>Forgot password?</Button>
      ) : !isRegister && identifier.includes("@") ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => requestEmailSignIn("code")}>Email me a code</Button>
          <Button type="button" variant="link" className="h-auto p-0" disabled={pending !== null} onClick={() => requestEmailSignIn("link")}>Email me a sign-in link</Button>
        </div>
      ) : null}
      {providers.length > 0 && (enteringIdentifier || isRegister) ? (
        <div role="group" aria-labelledby="social-sign-in" className="grid gap-3 pt-2">
          <p id="social-sign-in" className="text-sm text-muted-foreground">Or continue with</p>
          <div className="grid grid-flow-col auto-cols-fr gap-2">
            {providers.map((provider) => (
              <Button key={provider} type="button" variant="outline" size="lg" className="min-w-0 px-2" aria-label={`Continue with ${socialProviderNames[provider]}`} disabled={pending !== null} onClick={() => void signInWithProvider(provider)}>
                {pending === provider ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <SocialProviderIcon provider={provider} />}
                {socialProviderNames[provider]}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </form>
  );
}
