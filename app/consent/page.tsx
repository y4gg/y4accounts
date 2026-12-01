import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AuthShell, InvalidSignInRequest } from "@/components/auth-shell";
import { ConsentForm } from "@/components/consent-form";
import { auth } from "@/lib/auth";
import { needsTwoFactor, twoFactorRequiredPath } from "@/lib/account-policy";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { getCurrentSession } from "@/lib/session";

const scopeDetails = new Map([
  ["openid", { label: "Account ID", description: "A unique identifier for your y4 account." }],
  ["profile", { label: "Profile", description: "Your display name, given and family names, and profile picture." }],
  ["email", { label: "Email", description: "Your email address and whether it’s verified." }],
]);

const claimDetails = new Map([
  ["sub", { scope: "openid", label: "Account ID" }],
  ["name", { scope: "profile", label: "Display name" }],
  ["given_name", { scope: "profile", label: "Given name" }],
  ["family_name", { scope: "profile", label: "Family name" }],
  ["picture", { scope: "profile", label: "Profile picture" }],
  ["email", { scope: "email", label: "Email address" }],
  ["email_verified", { scope: "email", label: "Email verification status" }],
]);

export default async function ConsentPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const query = await getVerifiedOAuthQuery(await searchParams);
  const clientId = query?.get("client_id");
  const callback = URL.parse(query?.get("redirect_uri") ?? "");
  if (!query || !clientId || !callback) return <InvalidSignInRequest />;

  const session = await getCurrentSession();
  if (!session) redirect(`/login?${query.toString()}`);
  if (needsTwoFactor(session)) redirect(`${twoFactorRequiredPath}?${query.toString()}`);

  let name: string;
  try {
    const client = await auth.api.getOAuthClientPublic({
      query: { client_id: clientId },
      headers: await headers(),
    });
    name = client.client_name?.trim() || callback.host;
  } catch (error) {
    if (error instanceof APIError) return <InvalidSignInRequest />;
    throw error;
  }

  const scopes = new Set((query.get("scope") ?? "openid").split(/\s+/).filter(Boolean));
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

  const permissions = Array.from(scopes, (scope) => {
    const details = scopeDetails.get(scope);
    return { key: `scope:${scope}`, label: details?.label ?? scope, description: details?.description };
  });
  const additionalClaims = userInfoClaims.flatMap((name) => {
    const details = claimDetails.get(name);
    return details && scopes.has(details.scope) ? [] : [details?.label ?? name];
  });
  if (additionalClaims.length) {
    permissions.push({ key: "claims", label: "Additional information", description: additionalClaims.join(", ") });
  }

  return (
    <AuthShell
      title={<>Sign in to <bdi>{name}</bdi></>}
      description={name === callback.host ? undefined : <bdi dir="ltr">{callback.host}</bdi>}
    >
      <div className="grid gap-6 text-base">
        <dl className="rounded-lg border bg-muted/70 px-4 py-3">
          <dt className="text-muted-foreground">Signed in as</dt>
          <dd className="wrap-anywhere font-semibold"><bdi>{session.user.email}</bdi></dd>
        </dl>
        {permissions.length ? (
          <section aria-labelledby="consent-permissions" className="wrap-anywhere">
            <h2 id="consent-permissions" className="text-lg font-semibold">Information you’ll share</h2>
            <ul role="list" className="mt-2 divide-y border-y">
              {permissions.map(({ key, label, description }) => (
                <li key={key} className="py-2.5">
                  <p className="font-semibold">{label}</p>
                  {description ? <p className="text-muted-foreground">{description}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <ConsentForm />
      </div>
    </AuthShell>
  );
}
