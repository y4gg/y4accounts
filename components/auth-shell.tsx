import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AccountSwitchBack } from "@/components/account-switch-back";
import { AuthForm } from "@/components/auth-form";
import { BrandLetters } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { enabledSocialProviders } from "@/lib/auth";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { socialAuthError, socialAuthSetupError } from "@/lib/social-auth";
import { getCurrentSession, getSignedInPath } from "@/lib/session";

export function AuthShell({ title, description, back, children, footer, after }: {
  title: string;
  description?: string;
  back?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1">
      <div className="flex items-end bg-brand px-4 pt-8 pb-6 sm:px-8 lg:sticky lg:top-0 lg:h-svh lg:p-12">
        <BrandLetters className="h-12 lg:h-auto lg:w-full lg:max-w-md" />
      </div>
      <main className="px-4 py-8 sm:px-8 sm:py-12 lg:grid lg:content-center lg:px-20">
        <div className="grid w-full max-w-md gap-7">
          <header className="grid gap-2">
            {back}
            <h1 className="text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">{title}</h1>
            {description ? <p className="leading-relaxed wrap-anywhere text-muted-foreground">{description}</p> : null}
          </header>
          {children ? <div className="min-w-0">{children}</div> : null}
          {footer || after ? <div className="grid gap-3 text-sm">{footer}{after}</div> : null}
        </div>
      </main>
    </div>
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
      <Button asChild className="h-11 w-full">
        <Link href={returnTo}>{returnLabels[returnTo]}</Link>
      </Button>
    </AuthShell>
  );
}

export function InvalidSignInRequest() {
  return <AuthErrorScreen title="Sign-in request unavailable" description="Return to your app and start sign-in again." />;
}

type AuthPageProps = {
  mode: "login" | "register";
  searchParams?: Promise<AuthSearchParams>;
};

const authPageCopy = {
  login: { title: "Sign in to y4", description: undefined },
  register: { title: "Create your y4 account", description: "Use it to sign in to every y4 app." },
};

const authTerms = (
  <p className="leading-relaxed text-muted-foreground">
    By continuing, you agree to the y4 terms and privacy policy.
  </p>
);

export function AuthPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<AuthPageSkeleton mode={props.mode} />}>
      <AuthPageContent {...props} />
    </Suspense>
  );
}

function AuthPageSkeleton({ mode }: Pick<AuthPageProps, "mode">) {
  const isRegister = mode === "register";

  return (
    <AuthShell {...authPageCopy[mode]} footer={<Skeleton className="my-0.5 h-4 w-44" />} after={authTerms}>
      <LoadingStatus>{isRegister ? "Loading registration…" : "Loading sign-in…"}</LoadingStatus>
      <div className="grid gap-4">
        {(isRegister ? ["w-17", "w-23", "w-32", "w-16"] : ["w-40"]).map((width) => (
          <div key={width} className="grid gap-2">
            <div className="grid h-5.5 content-center"><Skeleton className={`h-3.5 ${width}`} /></div>
            <Skeleton className="h-11 rounded-md" />
          </div>
        ))}
        <div className="grid gap-2">
          <Skeleton className="h-11 rounded-md" />
          {!isRegister ? <Skeleton className="h-11 rounded-md" /> : null}
        </div>
        {enabledSocialProviders.length ? (
          <div className="grid gap-3 pt-2">
            <div className="grid h-5 content-center"><Skeleton className="h-3 w-28" /></div>
            <div className="grid grid-flow-col auto-cols-fr gap-2">
              {enabledSocialProviders.map((provider) => <Skeleton key={provider} className="h-11 rounded-md" />)}
            </div>
          </div>
        ) : null}
      </div>
    </AuthShell>
  );
}

async function AuthPageContent({ mode, searchParams }: AuthPageProps) {
  const params = searchParams ? await searchParams : {};
  const oauthQuery = await getVerifiedOAuthQuery(params);
  if (params.sig && !oauthQuery) return <InvalidSignInRequest />;

  const switchingAccount = !oauthQuery && params.switch === "true";
  const startWithPasswordReset = mode === "login" && params.reset === "true";
  const session = oauthQuery ? null : await getCurrentSession();
  const setupError = socialAuthSetupError(params.error, params.provider);
  const back = switchingAccount ? <AccountSwitchBack accountId={session?.user.id} /> : null;
  if (setupError) {
    const page = mode === "register" ? "/register" : "/login";
    return <AuthErrorScreen {...setupError} back={back} returnTo={switchingAccount ? `${page}?switch=true` : page} />;
  }
  if (!switchingAccount && !startWithPasswordReset && session) redirect(getSignedInPath(session));

  const isRegister = mode === "register";
  const otherPage = isRegister ? "/login" : "/register";
  const otherLink = oauthQuery ? `${otherPage}?${oauthQuery.toString()}` : `${otherPage}${switchingAccount ? "?switch=true" : ""}`;

  return (
    <AuthShell
      title={switchingAccount ? (isRegister ? "Create another account" : "Sign in to another account") : authPageCopy[mode].title}
      description={switchingAccount ? undefined : authPageCopy[mode].description}
      back={back}
      after={authTerms}
      footer={(
        <p className="text-muted-foreground">
          {isRegister ? "Already have an account? " : "New to y4? "}
          <Link className="focus-ring rounded-sm font-semibold text-foreground underline underline-offset-4" href={otherLink}>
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
        startWithPasswordReset={startWithPasswordReset}
        providers={enabledSocialProviders}
        initialError={socialAuthError(params.error, "sign-in")}
      />
    </AuthShell>
  );
}
