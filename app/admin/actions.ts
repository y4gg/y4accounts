"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { oauthClient } from "@/lib/db/schema";
import { readApplicationAccess } from "@/lib/oauth-access";
import { callbackError, readApplicationDetails, registerApplication, revalidateApplications, rotateApplicationSecret } from "@/lib/oauth-applications";
import { requireAdminSession } from "@/lib/session";

export async function createApplicationAction(formData: FormData) {
  await requireAdminSession();
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }
  return registerApplication(formData, requestHeaders);
}

export async function rotateApplicationSecretAction(id: string) {
  await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }
  return rotateApplicationSecret(id);
}

export async function updateApplicationAction(id: string, formData: FormData) {
  await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Applications in y4 and try again." };
  }
  const details = readApplicationDetails(formData);
  if (!details.ok) return details;
  const { name, description, websiteUrl, redirectUris, skipConsent, tokenEndpointAuthMethod } = details;

  try {
    // Managed registrations are shared by all admins, including legacy rows with no owner.
    const result = await db.transaction(async (tx) => {
      const [current] = await tx.select({
        disabled: oauthClient.disabled,
        accessList: oauthClient.accessList,
        metadata: oauthClient.metadata,
        redirectUris: oauthClient.redirectUris,
      }).from(oauthClient).where(eq(oauthClient.id, id)).for("update");
      if (!current) return { ok: false as const, error: "This application no longer exists." };
      if (!redirectUris.length && (current.disabled !== true || current.redirectUris.length > 0)) {
        return { ok: false as const, error: callbackError };
      }

      const access = await readApplicationAccess(formData, current.accessList, tx);
      if (!access.ok) return access;
      await tx.update(oauthClient).set({
        accessList: access.accessList,
        name,
        uri: websiteUrl || null,
        redirectUris,
        skipConsent,
        tokenEndpointAuthMethod,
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
