import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AccountSwitchBack } from "@/components/account-switch-back";
import { AuthForm } from "@/components/auth-form";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { enabledSocialProviders } from "@/lib/auth";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { socialAuthError, socialAuthSetupError } from "@/lib/social-auth";
import { getCurrentSession, getSignedInPath } from "@/lib/session";
import { cn } from "@/lib/utils";

export function AuthShell({ title, description, back, children, footer, after }: {
  title: string;
  description: string;
  back?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-8 sm:py-12">
      <div className="grid w-full max-w-lg gap-5">
        <div className="justify-self-center"><BrandMark size={48} /></div>
        <Card className={cn("gap-6 rounded-xl", footer ? "pb-0" : undefined)}>
          <CardHeader className="sm:px-8">
            {back}
            <CardTitle className="text-3xl sm:text-4xl"><h1>{title}</h1></CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          {children ? <CardContent className="sm:px-8">{children}</CardContent> : null}
          {footer ? (
            <CardFooter className="border-t text-sm sm:px-8 [.border-t]:py-4">{footer}</CardFooter>
          ) : null}
        </Card>
        {after}
      </div>
    </main>
  );
}

const returnLabels = {
  "/login": "Go to Y4 sign-in",
  "/register": "Back to registration",
  "/account": "Back to Account settings",
  "/login?switch=true": "Back to sign in",
  "/register?switch=true": "Back to registration",
};

export function AuthErrorScreen({ title, description, returnTo = "/login", back }: {
  title: string;
  description: string;
  returnTo?: keyof typeof returnLabels;
  back?: ReactNode;
}) {
  return (
    <AuthShell title={title} description={description} back={back}>
      <Button asChild className="h-11 w-full text-base font-semibold">
        <Link href={returnTo}>{returnLabels[returnTo]}</Link>
      </Button>
    </AuthShell>
  );
}

export function InvalidSignInRequest() {
  return <AuthErrorScreen title="Sign-in request unavailable" description="Return to your app and start sign-in again." />;
}

export async function AuthPage({ mode, searchParams }: {
  mode: "login" | "register";
  searchParams: Promise<AuthSearchParams>;
}) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  if (params.sig && !oauthQuery) return <InvalidSignInRequest />;

  const switchingAccount = !oauthQuery && params.switch === "true";
  const session = oauthQuery ? null : await getCurrentSession();
  const setupError = socialAuthSetupError(params.error, params.provider);
  const back = switchingAccount ? <AccountSwitchBack accountId={session?.user.id} /> : null;
  if (setupError) {
    const page = mode === "register" ? "/register" : "/login";
    return <AuthErrorScreen {...setupError} back={back} returnTo={switchingAccount ? `${page}?switch=true` : page} />;
  }
  if (!switchingAccount && session) redirect(getSignedInPath(session));

  const isRegister = mode === "register";
  const otherPage = isRegister ? "/login" : "/register";
  const otherLink = oauthQuery ? `${otherPage}?${oauthQuery.toString()}` : `${otherPage}${switchingAccount ? "?switch=true" : ""}`;

  return (
    <AuthShell
      title={switchingAccount ? (isRegister ? "Create another account" : "Sign in to another account") : isRegister ? "Create your account" : "Welcome back"}
      description={switchingAccount ? "Keep this account signed in while you add another session." : isRegister ? "Use one y4 account across all y4 apps." : "Sign in with your y4 account."}
      back={back}
      after={(
        <p className="px-4 text-center text-sm leading-relaxed text-muted-foreground">
          By continuing, you agree to the y4 terms and privacy policy.
        </p>
      )}
      footer={(
        <p className="text-muted-foreground">
          {isRegister ? "Already have an account? " : "New to y4? "}
          <Link className="ms-1 text-foreground underline underline-offset-4" href={otherLink}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      )}
    >
      <AuthForm
        mode={mode}
        oauthSignIn={!!oauthQuery}
        oauthQuery={oauthQuery?.toString()}
        promptCreate={oauthQuery?.get("prompt")?.split(/\s+/).includes("create") ?? false}
        switchingAccount={switchingAccount}
        providers={enabledSocialProviders}
        initialError={socialAuthError(params.error, "sign-in")}
      />
    </AuthShell>
  );
}
