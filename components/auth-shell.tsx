import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AuthForm } from "@/components/auth-form";
import { BrandMark } from "@/components/brand-mark";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { auth, enabledSocialProviders } from "@/lib/auth";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { getSamlCallbackURL } from "@/lib/saml-idp";
import { socialAuthError } from "@/lib/social-auth";
import { getCurrentSession, getSignedInPath } from "@/lib/session";

export function AuthShell({ title, description, children, footer, after }: {
  title: string;
  description: string;
  children?: ReactNode;
  footer?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <main className="y4-auth-page grid min-h-svh place-items-center bg-muted px-4 py-10">
      <div className="y4-auth-content grid w-full max-w-sm gap-6">
        <div className="justify-self-center"><BrandMark /></div>
        <Card>
          <CardHeader>
            <CardTitle className="break-words text-xl tracking-tight"><h1>{title}</h1></CardTitle>
            <CardDescription className="break-words">{description}</CardDescription>
          </CardHeader>
          {children ? <CardContent>{children}</CardContent> : null}
          {footer ? <CardFooter className="justify-center text-center text-sm">{footer}</CardFooter> : null}
        </Card>
        {after}
      </div>
    </main>
  );
}

export function InvalidSignInRequest() {
  return <AuthShell title="Sign-in request unavailable" description="Return to your app and start sign-in again." />;
}

export async function AuthPage({ mode, searchParams }: {
  mode: "login" | "register";
  searchParams: Promise<AuthSearchParams>;
}) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  if (params.sig && !oauthQuery) return <InvalidSignInRequest />;

  const samlCallbackURL = getSamlCallbackURL(params.callbackURL, auth.options.baseURL);
  const samlSignIn = samlCallbackURL !== null;
  const switchingAccount = params.switch === "true";
  if (!oauthQuery && !samlSignIn && !switchingAccount) {
    const session = await getCurrentSession();
    if (session) redirect(getSignedInPath(session));
  }

  const isRegister = mode === "register";
  const otherPage = isRegister ? "/login" : "/register";
  const otherQuery = new URLSearchParams();
  if (oauthQuery) {
    oauthQuery.forEach((value, key) => otherQuery.append(key, value));
  } else if (samlCallbackURL) {
    otherQuery.set("callbackURL", new URL(samlCallbackURL, auth.options.baseURL).href);
  } else if (switchingAccount) {
    otherQuery.set("switch", "true");
  }
  const otherLink = otherQuery.size ? `${otherPage}?${otherQuery.toString()}` : otherPage;

  return (
    <AuthShell
      title={switchingAccount ? (isRegister ? "Create another account" : "Sign in to another account") : isRegister ? "Create your account" : "Welcome back"}
      description={switchingAccount ? "Keep this account signed in while you add another session." : isRegister ? "Use one Y4 account across all Y4 apps." : "Sign in with your Y4 account."}
      after={(
        <p className="px-4 text-center text-xs leading-relaxed text-muted-foreground">
          By continuing, you agree to the Y4 Accounts terms and privacy policy.
        </p>
      )}
      footer={(
        <p className="text-muted-foreground">
          {isRegister ? "Already have an account? " : "New to Y4 Accounts? "}
          <Link className="text-foreground underline underline-offset-4" href={otherLink}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      )}
    >
      <AuthForm
        mode={mode}
        oauthSignIn={!!oauthQuery}
        promptCreate={oauthQuery?.get("prompt")?.split(/\s+/).includes("create") ?? false}
        callbackURL={samlCallbackURL ?? "/"}
        providers={enabledSocialProviders}
        initialError={socialAuthError(params.error, "sign-in")}
      />
    </AuthShell>
  );
}
