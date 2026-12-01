import Link from "next/link";
import type { Metadata } from "next";

import { AuthShell, InvalidSignInRequest } from "@/components/auth-shell";
import { ConfirmEmailSignIn } from "@/components/confirm-email-sign-in";
import { Button } from "@/components/ui/button";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";

export const metadata: Metadata = { referrer: "no-referrer" };

export default async function MagicLinkPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  if (params.sig && !oauthQuery) return <InvalidSignInRequest />;

  const token = typeof params.token === "string" ? params.token : "";
  const login = oauthQuery ? `/login?${oauthQuery}` : params.switch === "true" ? "/login?switch=true" : "/login";
  return (
    <AuthShell
      title={token ? "Confirm your sign-in" : "Sign-in link unavailable"}
      description={token ? "Continue to Y4 Accounts using the link you requested." : "Return to sign in and request a new link."}
      footer={<Button asChild variant="link" className="h-auto p-0"><Link href={login}>Back to sign in</Link></Button>}
    >
      {token ? <ConfirmEmailSignIn
        token={token}
        oauthSignIn={!!oauthQuery}
        promptCreate={oauthQuery?.get("prompt")?.split(/\s+/).includes("create") ?? false}
      /> : null}
    </AuthShell>
  );
}
