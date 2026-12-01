"use server";

import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth, oidcScopes } from "@/lib/auth";
import { db } from "@/lib/db";
import { oauthClient } from "@/lib/db/schema";
import { isLoopbackHost, isWildcardCallbackUrl } from "@/lib/oauth-callbacks";
import { requireAdminSession } from "@/lib/session";

const issuer = new URL(auth.options.baseURL);
const callbackError = "Enter up to 20 callback URLs without fragments. Put * in the first subdomain label or at the end of a path as /*.";

function isAllowedApplicationUrl(value: string, field: "website" | "callback") {
  if (/[#\\\s]/.test(value)) return false;

  const url = URL.parse(value);
  if (!url || url.username || url.password || url.hash) return false;
  if ((value.includes("*") || url.hostname.includes("*")) &&
      (field !== "callback" || !isWildcardCallbackUrl(value))) return false;

  if (url.protocol === "https:") {
    const loopback = /^(localhost\.*|127(?:\.\d+){3}|\[::1\]|\[::ffff:7f[\da-f]{2}:[\da-f]+\])$/.test(url.hostname);
    return field === "website" || !loopback;
  }
  return url.protocol === "http:" && issuer.protocol === "http:" &&
    isLoopbackHost(issuer.hostname) && isLoopbackHost(url.hostname);
}

function readApplicationDetails(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const websiteUrl = String(formData.get("websiteUrl") ?? "").trim();
  const redirectUris = [...new Set(String(formData.get("redirectUris") ?? "").split(/\r?\n/).map((uri) => uri.trim()).filter(Boolean))];
  const skipConsent = formData.has("skipConsent");

  if (!name || name.length > 120 || !description || description.length > 1000) {
    return { ok: false as const, error: "Add a name up to 120 characters and a description up to 1,000 characters." };
  }
  if (websiteUrl && (websiteUrl.length > 2048 || !isAllowedApplicationUrl(websiteUrl, "website"))) {
    return { ok: false as const, error: "Enter a valid HTTPS website URL without credentials or fragments." };
  }
  if (redirectUris.length > 20 || redirectUris.some((uri) => uri.length > 2048 || !isAllowedApplicationUrl(uri, "callback"))) {
    return { ok: false as const, error: callbackError };
  }

  return { ok: true as const, name, description, websiteUrl, redirectUris, skipConsent };
}

function revalidateApplications() {
  revalidatePath("/admin");
  revalidatePath("/admin/applications");
}

export async function createApplicationAction(formData: FormData) {
  await requireAdminSession();
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }
  const details = readApplicationDetails(formData);
  if (!details.ok) return details;
  const { name, description, websiteUrl, redirectUris, skipConsent } = details;
  if (!redirectUris.length) return { ok: false as const, error: callbackError };

  try {
    const client = await auth.api.adminCreateOAuthClient({
      headers: requestHeaders,
      body: {
        client_name: name,
        client_uri: websiteUrl || undefined,
        redirect_uris: redirectUris,
        metadata: { description },
        scope: oidcScopes.join(" "),
        application_type: "web",
        grant_types: ["authorization_code"],
        token_endpoint_auth_method: "client_secret_basic",
        require_pkce: true,
        skip_consent: skipConsent,
      },
    });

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

export async function updateApplicationAction(id: string, formData: FormData) {
  await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }
  const details = readApplicationDetails(formData);
  if (!details.ok) return details;
  const { name, description, websiteUrl, redirectUris, skipConsent } = details;

  try {
    // Managed registrations are shared by all admins, including legacy rows with no owner.
    const result = await db.transaction(async (tx) => {
      const [current] = await tx.select({
        disabled: oauthClient.disabled,
        metadata: oauthClient.metadata,
        redirectUris: oauthClient.redirectUris,
      }).from(oauthClient).where(eq(oauthClient.id, id)).for("update");
      if (!current) return { ok: false as const, error: "This application no longer exists." };
      if (!redirectUris.length && (current.disabled !== true || current.redirectUris.length > 0)) {
        return { ok: false as const, error: callbackError };
      }

      await tx.update(oauthClient).set({
        name,
        uri: websiteUrl || null,
        redirectUris,
        skipConsent,
        metadata: { ...current.metadata, description },
        updatedAt: new Date(),
      }).where(eq(oauthClient.id, id));
      return { ok: true as const };
    });

    if (result.ok) revalidateApplications();
    return result;
  } catch {
    return { ok: false as const, error: "That application could not be updated. Try again." };
  }
}

export async function deleteApplicationAction(id: string) {
  await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }

  await db.delete(oauthClient).where(eq(oauthClient.id, id));
  revalidateApplications();
  return { ok: true as const };
}
