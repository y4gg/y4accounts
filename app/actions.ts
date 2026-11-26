"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { user } from "@/lib/db/schema";
import { getCurrentSession } from "@/lib/session";

export async function updateProfileAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  if (!name) return { ok: false, error: "Your name is required." };

  const currentSession = await getCurrentSession();
  if (!currentSession) return { ok: false, error: "Sign in again before saving profile changes." };

  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, currentSession.user.id));
  revalidatePath("/account");
  return { ok: true, name, timezone };
}

export async function setPasswordAction(newPassword: string) {
  const requestHeaders = await headers();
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
