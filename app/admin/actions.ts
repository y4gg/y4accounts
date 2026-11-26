"use server";

import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth, oidcScopes } from "@/lib/auth";
import { db } from "@/lib/db";
import { oauthClient } from "@/lib/db/schema";
import { requireAdminSession } from "@/lib/session";

const issuer = new URL(auth.options.baseURL);

function isAllowedApplicationUrl(value: string) {
  if (/[*#\\\s]/.test(value)) return false;

  const url = URL.parse(value);
  if (!url || url.username || url.password || url.hash) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && issuer.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export async function createApplicationAction(formData: FormData) {
  await requireAdminSession();
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in Y4 Accounts and try again." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const websiteUrl = String(formData.get("websiteUrl") ?? "").trim();
  const redirectUris = [...new Set(String(formData.get("redirectUris") ?? "").split(/\r?\n/).map((uri) => uri.trim()).filter(Boolean))];

  if (!name || name.length > 120 || !description || description.length > 1000) {
    return { ok: false as const, error: "Add a name up to 120 characters and a description up to 1,000 characters." };
  }
  if (websiteUrl && (websiteUrl.length > 2048 || !isAllowedApplicationUrl(websiteUrl))) {
    return { ok: false as const, error: "Enter a valid HTTPS website URL without credentials or fragments." };
  }
  if (!redirectUris.length || redirectUris.length > 20 || redirectUris.some((uri) => uri.length > 2048 || !isAllowedApplicationUrl(uri))) {
    return { ok: false as const, error: "Enter exact callback URLs, one per line, without wildcards or fragments." };
  }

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
        skip_consent: true,
      },
    });

    if (!client.client_secret) return { ok: false as const, error: "Could not issue client credentials." };

    revalidatePath("/admin");
    revalidatePath("/admin/applications");
    return { ok: true as const, clientId: client.client_id, clientSecret: client.client_secret };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof APIError && error.body?.error === "invalid_client_metadata"
        ? "Use valid HTTPS callback URLs without URL credentials. Local HTTP callbacks are available when running Y4 Accounts locally."
        : "That application could not be created. Try again.",
    };
  }
}

export async function deleteApplicationAction(id: string) {
  await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in Y4 Accounts and try again." };
  }

  await db.delete(oauthClient).where(eq(oauthClient.id, id));
  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { ok: true as const };
}
