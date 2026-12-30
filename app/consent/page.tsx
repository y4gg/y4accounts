import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AuthShell, InvalidSignInRequest } from "@/components/auth-shell";
import { ConsentForm } from "@/components/consent-form";
import { auth } from "@/lib/auth";
import { needsTwoFactor, twoFactorRequiredPath } from "@/lib/account-policy";
import { canAccessApplication } from "@/lib/oauth-access";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { getCurrentSession } from "@/lib/session";

const scopeLabels: Record<string, string> = {
  openid: "Your y4 account ID",
  profile: "Your name, username, and profile picture",
  email: "Your email address and verification status",
};

export default async function ConsentPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const query = await getVerifiedOAuthQuery(await searchParams);
  const clientId = query?.get("client_id");
  const callback = URL.parse(query?.get("redirect_uri") ?? "");
  if (!query || !clientId || !callback) return <InvalidSignInRequest />;

  const session = await getCurrentSession();
  if (!session) redirect(`/login?${query.toString()}`);
  if (needsTwoFactor(session)) redirect(`${twoFactorRequiredPath}?${query.toString()}`);
  if (!await canAccessApplication(clientId, session.user.id)) redirect(`/app-restricted?${query}`);

  let name: string;
  try {
    const client = await auth.api.getOAuthClientPublic({
      query: { client_id: clientId },
      headers: await headers(),
    });
    name = client.client_name ?? callback.host;
  } catch (error) {
    if (error instanceof APIError) return <InvalidSignInRequest />;
    throw error;
  }

  const scopes = (query.get("scope") ?? "openid").split(/\s+/).filter(Boolean);
  const requestedClaims = query.get("claims");
  let userInfoClaims: string[] = [];
  if (requestedClaims) {
    try {
      const claims = JSON.parse(requestedClaims);
      const userinfo = claims && typeof claims === "object" && !Array.isArray(claims) ? claims.userinfo : null;
      userInfoClaims = userinfo && typeof userinfo === "object" && !Array.isArray(userinfo) ? Object.keys(userinfo) : [];
    } catch {
      return <InvalidSignInRequest />;
    }
  }

  return (
    <AuthShell title={`Share your account information with ${name}?`} description={`Sign in at ${callback.host} with ${session.user.email}.`}>
      <h2 className="font-medium">Information this app is requesting</h2>
      <ul className="mt-3 grid list-disc gap-2 rounded-md bg-tonal-subtle py-4 pe-4 ps-9 wrap-anywhere text-muted-foreground">
        {scopes.map((scope) => <li key={scope}>{scopeLabels[scope] ?? scope}</li>)}
        {userInfoClaims.length ? <li>Profile fields ({userInfoClaims.join(", ")})</li> : null}
      </ul>
      <ConsentForm />
    </AuthShell>
  );
}
