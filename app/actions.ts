"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { user } from "@/lib/db/schema";

export async function updateProfileAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 200) return { ok: false, error: "Enter a name up to 200 characters." };

  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false, error: "Open Account settings in Y4 Accounts and try again." };
  }
  const currentSession = await auth.api.getSession({ headers: requestHeaders, query: { disableCookieCache: true } });
  if (!currentSession) return { ok: false, error: "Sign in again before saving profile changes." };

  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, currentSession.user.id));
  revalidatePath("/account");
  return { ok: true, name };
}

export async function setPasswordAction(newPassword: string) {
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { error: "Open Account settings in Y4 Accounts and try again." };
  }
  const currentSession = await auth.api.getSession({ headers: requestHeaders, query: { disableCookieCache: true } });
  if (!currentSession) return { error: "Sign in again before adding a password." };
  if (!currentSession.user.emailVerified) return { error: "Verify your email before adding a password." };

  const { sessionConfig } = await auth.$context;
  if (sessionConfig.freshAge && Date.now() - currentSession.session.createdAt.getTime() >= sessionConfig.freshAge * 1000) {
    return { error: "Sign out and sign back in before adding a password." };
  }

  try {
    await auth.api.setPassword({ headers: requestHeaders, body: { newPassword } });
    return {};
  } catch (error) {
    const message = error instanceof APIError ? error.body?.message : undefined;
    return { error: message || "Your password could not be added. Try again." };
  }
}
