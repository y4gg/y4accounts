import { redirect } from "next/navigation";

import { AuthShell, InvalidSignInRequest } from "@/components/auth-shell";
import { RequiredTwoFactor } from "@/components/required-two-factor";
import { needsTwoFactor } from "@/lib/account-policy";
import { auth } from "@/lib/auth";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { getCurrentSession, getSignedInPath } from "@/lib/session";

export default async function TwoFactorRequiredPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  if (params.sig && !oauthQuery) return <InvalidSignInRequest />;

  const session = await getCurrentSession();
  if (!session) redirect(oauthQuery ? `/login?${oauthQuery}` : "/login");
  const verified = !needsTwoFactor(session);
  if (verified && !oauthQuery) redirect(getSignedInPath(session));

  const enrolled = !!session.user.twoFactorEnabled;
  const credential = !verified && !enrolled
    ? await (await auth.$context).internalAdapter.findCredentialAccount(session.user.id)
    : null;

  return (
    <AuthShell
      title={verified ? "Continue sign-in" : enrolled ? "Verify your sign-in" : "Set up two-factor authentication"}
      description={verified ? "You’re ready to sign in." : enrolled
        ? "An administrator requires an authenticator code or recovery code for this account."
        : "An administrator requires two-factor authentication. Connect an authenticator app to continue."}
    >
      <RequiredTwoFactor enrolled={enrolled} verified={verified} hasPassword={!!credential?.password} oauthSignIn={!!oauthQuery} />
    </AuthShell>
  );
}
