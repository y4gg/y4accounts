import "server-only";

import { APIError } from "better-auth/api";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";

import { auth, hashOAuthClientSecret, oidcScopes, registerDeveloperOAuthClient } from "@/lib/auth";
import { db } from "@/lib/db";
import { oauthClient, registrationAccess } from "@/lib/db/schema";
import { readApplicationAccess } from "@/lib/oauth-access";
import { isLoopbackHost, isWildcardCallbackUrl } from "@/lib/oauth-callbacks";

const issuer = new URL(auth.options.baseURL);
export const callbackError = "Enter up to 20 callback URLs without fragments. Put * in the first subdomain label or at the end of a path as /*.";
const exactCallbackError = "Enter one to 20 exact callback URLs without fragments or wildcards.";

export const clientCanRotateSecret = sql<boolean>`coalesce(${oauthClient.clientSecret}, '') <> ''
  and coalesce(${oauthClient.tokenEndpointAuthMethod}, 'client_secret_basic') in ('client_secret_basic', 'client_secret_post')`;

export function developerApplicationCondition(userId: string) {
  return and(eq(oauthClient.userId, userId), sql`${oauthClient.metadata} @> '{"developerRegistration": true}'::jsonb`);
}

function isAllowedApplicationUrl(value: string, field: "website" | "callback", allowWildcards: boolean) {
  if (/[#\\\s]/.test(value)) return false;

  const url = URL.parse(value);
  if (!url || url.username || url.password || url.hash) return false;
  if ((value.includes("*") || url.hostname.includes("*")) &&
      (field !== "callback" || !allowWildcards || !isWildcardCallbackUrl(value))) return false;

  if (url.protocol === "https:") {
    const loopback = /^(localhost\.*|127(?:\.\d+){3}|\[::1\]|\[::ffff:7f[\da-f]{2}:[\da-f]+\])$/.test(url.hostname);
    return field === "website" || !loopback;
  }
  return url.protocol === "http:" && issuer.protocol === "http:" &&
    isLoopbackHost(issuer.hostname) && isLoopbackHost(url.hostname);
}

export function readApplicationDetails(formData: FormData, allowWildcards = true) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const websiteUrl = String(formData.get("websiteUrl") ?? "").trim();
  const redirectUris = [...new Set(String(formData.get("redirectUris") ?? "").split(/\r?\n/).map((uri) => uri.trim()).filter(Boolean))];
  const skipConsent = formData.has("skipConsent");
  const tokenEndpointAuthMethod = formData.get("tokenEndpointAuthMethod") ?? undefined;

  if (!name || name.length > 120 || !description || description.length > 1000) {
    return { ok: false as const, error: "Add a name up to 120 characters and a description up to 1,000 characters." };
  }
  if (websiteUrl && (websiteUrl.length > 2048 || !isAllowedApplicationUrl(websiteUrl, "website", false))) {
    return { ok: false as const, error: "Enter a valid HTTPS website URL without credentials or fragments." };
  }
  if (redirectUris.length > 20 || redirectUris.some((uri) => uri.length > 2048 || !isAllowedApplicationUrl(uri, "callback", allowWildcards))) {
    return { ok: false as const, error: allowWildcards ? callbackError : exactCallbackError };
  }
  if (tokenEndpointAuthMethod !== undefined && tokenEndpointAuthMethod !== "client_secret_basic" && tokenEndpointAuthMethod !== "client_secret_post") {
    return { ok: false as const, error: "Choose a supported token endpoint authentication method." };
  }

  return { ok: true as const, name, description, websiteUrl, redirectUris, skipConsent, tokenEndpointAuthMethod };
}

export function revalidateApplications() {
  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath("/account/developer");
}

export async function registerApplication(formData: FormData, requestHeaders: Headers, developerId?: string) {
  const details = readApplicationDetails(formData, !developerId);
  if (!details.ok) return details;
  const { name, description, websiteUrl, redirectUris, skipConsent, tokenEndpointAuthMethod } = details;
  if (!redirectUris.length) return { ok: false as const, error: developerId ? exactCallbackError : callbackError };

  const input: Parameters<typeof auth.api.adminCreateOAuthClient>[0] = {
    headers: requestHeaders,
    body: {
      client_name: name,
      client_uri: websiteUrl || undefined,
      redirect_uris: redirectUris,
      metadata: developerId ? { description, developerRegistration: true } : { description },
      scope: oidcScopes.join(" "),
      application_type: "web",
      grant_types: ["authorization_code"],
      token_endpoint_auth_method: tokenEndpointAuthMethod ?? "client_secret_basic",
      require_pkce: true,
      skip_consent: developerId ? false : skipConsent,
    },
  };

  try {
    const access = developerId ? { ok: true as const, accessList: null } : await readApplicationAccess(formData);
    if (!access.ok) return access;
    const client = developerId
      ? await registerDeveloperOAuthClient(developerId, input)
      : await registrationAccess.run(access.accessList, () => auth.api.adminCreateOAuthClient(input));
    if (!client.client_secret) return { ok: false as const, error: "Could not issue client credentials." };

    revalidateApplications();
    return { ok: true as const, clientId: client.client_id, clientSecret: client.client_secret };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof APIError && error.body?.error === "invalid_client_metadata"
        ? "Use valid HTTPS callback URLs without URL credentials. Local HTTP callbacks are available when running y4 locally."
        : "That application could not be created. Try again.",
    };
  }
}

export async function rotateApplicationSecret(id: string, developerId?: string) {
  const condition = and(
    eq(oauthClient.id, id),
    clientCanRotateSecret,
    developerId === undefined ? undefined : developerApplicationCondition(developerId),
  );

  try {
    const [current] = await db.select({ secretHash: oauthClient.clientSecret }).from(oauthClient).where(condition);
    if (!current?.secretHash) {
      return { ok: false as const, error: "This client is unavailable or does not use a client secret." };
    }

    const clientSecret = randomBytes(32).toString("base64url");
    // Keep an overlapping rotation from replacing the secret another request just issued.
    const [client] = await db.update(oauthClient).set({
      clientSecret: hashOAuthClientSecret(clientSecret),
      updatedAt: new Date(),
    }).where(and(condition, eq(oauthClient.clientSecret, current.secretHash)))
      .returning({ clientId: oauthClient.clientId });
    if (!client) {
      return { ok: false as const, error: "This client changed. Close this dialog and try again." };
    }

    return { ok: true as const, clientId: client.clientId, clientSecret };
  } catch {
    return { ok: false as const, error: "Could not rotate the client secret. Try again." };
  }
}
