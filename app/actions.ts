"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { APIError } from "better-auth/api";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { needsTwoFactor } from "@/lib/account-policy";
import { isUniqueViolation } from "@/lib/db/errors";
import { user } from "@/lib/db/schema";
import { getCurrentSession } from "@/lib/session";
import { parseUsername, usernameLockedMessage, usernameTaken } from "@/lib/usernames";

export async function updateProfileAction(formData: FormData) {
  // Each field saves by itself, so a missing one stays unchanged.
  const name = formData.has("name") ? String(formData.get("name")).trim() : undefined;
  if (name !== undefined && (!name || name.length > 200)) return { ok: false, error: "Enter a name up to 200 characters." };
  const { username, error } = parseUsername(formData.get("username"));
  if (error) return { ok: false, error };

  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false, error: "Open Account settings in y4 and try again." };
  }
  const currentSession = await getCurrentSession();
  if (!currentSession) return { ok: false, error: "Sign in again before saving profile changes." };
  if (needsTwoFactor(currentSession)) return { ok: false, error: "Complete two-factor authentication first." };
  if (currentSession.user.profileLocked) {
    return { ok: false, error: "An administrator has locked profile editing for this account." };
  }
  if (username !== undefined && currentSession.user.usernameLocked) return { ok: false, error: usernameLockedMessage };

  try {
    const [updated] = await db.update(user).set({ name, username, updatedAt: new Date() })
      .where(and(
        eq(user.id, currentSession.user.id),
        eq(user.profileLocked, false),
        username === undefined ? undefined : eq(user.usernameLocked, false),
      )).returning({ id: user.id });
    if (!updated) return { ok: false, error: "Reload Account settings before saving profile changes." };
  } catch (error) {
    if (isUniqueViolation(error, "user_username_unique")) return { ok: false, error: usernameTaken };
    throw error;
  }
  revalidatePath("/account");
  return { ok: true, name, username };
}

export async function setPasswordAction(newPassword: string) {
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { error: "Open Account settings in y4 and try again." };
  }
  const currentSession = await getCurrentSession();
  if (!currentSession) return { error: "Sign in again before adding a password." };
  if (needsTwoFactor(currentSession)) return { error: "Complete two-factor authentication first." };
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
