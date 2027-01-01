"use server";

import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { getAccountRole, hasAdminRole, isAccountBanned, isAccountRole, needsTwoFactor } from "@/lib/account-policy";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { isUniqueViolation } from "@/lib/db/errors";
import { oauthAccessToken, oauthRefreshToken, session, user } from "@/lib/db/schema";
import { sendAccountEmail } from "@/lib/email";
import { requireAdminSession } from "@/lib/session";
import { parseUsername, usernameTaken } from "@/lib/usernames";

type UserOperation = "profile" | "verify-email" | "access" | "ban" | "unban" | "revoke";

const operations = new Set<UserOperation>(["profile", "verify-email", "access", "ban", "unban", "revoke"]);
const banDurations = new Map([
  ["1d", 86_400_000],
  ["7d", 7 * 86_400_000],
  ["30d", 30 * 86_400_000],
  ["permanent", 0],
]);

export async function manageUserAction(id: string, operation: UserOperation, formData: FormData): Promise<{ error?: string; warning?: string }> {
  const actor = await requireAdminSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { error: "Open Users in Y4 Accounts and try again." };
  }
  if (typeof id !== "string" || !id || !operations.has(operation) || !(formData instanceof FormData)) {
    return { error: "Choose a valid user action." };
  }
  const isSelf = id === actor.user.id;
  if (isSelf && operation !== "profile") return { error: "Another administrator must manage your account access." };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const banReason = String(formData.get("reason") ?? "").trim();
  const banDuration = banDurations.get(String(formData.get("duration") ?? ""));
  if (operation === "profile" && (!name || name.length > 200)) return { error: "Enter a name up to 200 characters." };
  if (operation === "profile" && !isSelf && (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))) {
    return { error: "Enter a valid email address." };
  }
  if (operation === "ban" && (banReason.length > 500 || banDuration === undefined)) {
    return { error: "Choose a ban duration and keep the reason to 500 characters." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      // Take locks in the same order if two admins try to modify each other.
      const users = await tx.select().from(user).where(inArray(user.id, [...new Set([actor.user.id, id])]))
        .orderBy(user.id).for("update");
      const admin = users.find(({ id }) => id === actor.user.id);
      const target = users.find((entry) => entry.id === id);
      const now = new Date();
      const [currentSession] = await tx.select().from(session).where(and(
        eq(session.id, actor.session.id), eq(session.userId, actor.user.id), gt(session.expiresAt, now),
      )).for("update");

      if (!admin || !hasAdminRole(admin.role) || isAccountBanned(admin) || !currentSession ||
          currentSession.impersonatedBy || needsTwoFactor({ user: admin, session: currentSession })) {
        return { error: "Sign in with an administrator account and try again." };
      }
      if (!target) return { error: "This account no longer exists." };

      const changes: Partial<typeof user.$inferInsert> = {};
      let notice: Parameters<typeof sendAccountEmail>[1] | undefined;
      let revokeSessions = operation === "revoke";
      switch (operation) {
        case "profile": {
          const { username, error } = parseUsername(formData.get("username"));
          if (error) return { error };
          changes.name = name;
          if (username !== undefined) changes.username = username;
          if (!isSelf && email !== target.email.toLowerCase()) {
            const [existing] = await tx.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, email)).limit(1);
            if (existing) return { error: "Another account already uses that email address." };
            changes.email = email;
            changes.emailVerified = false;
            revokeSessions = true;
          }
          break;
        }
        case "verify-email":
          if (formData.get("expectedEmail") !== target.email) {
            return { error: "The email address changed. Reload this page and try again." };
          }
          if (!target.emailVerified) changes.emailVerified = true;
          break;
        case "access": {
          const role = formData.get("role");
          if (!isAccountRole(role)) return { error: "Choose a valid role." };
          changes.profileLocked = formData.has("profileLocked");
          changes.usernameLocked = formData.has("usernameLocked");
          changes.twoFactorRequired = formData.has("twoFactorRequired");
          const roleChanged = getAccountRole(target.role) !== role;
          if (roleChanged) changes.role = role;
          const newlyRequired = changes.twoFactorRequired && !target.twoFactorRequired;
          revokeSessions = roleChanged || newlyRequired;
          if (newlyRequired) {
            notice = {
              subject: "Two-factor authentication is required on Y4 Accounts",
              title: "Two-factor authentication is required",
              paragraphs: [
                "An administrator now requires two-factor authentication for your account. Your previous sessions were signed out.",
                target.twoFactorEnabled
                  ? "Use your authenticator app or a recovery code the next time you sign in."
                  : "Set up an authenticator app the next time you sign in.",
              ],
              action: { label: "Sign in to Y4 Accounts", url: new URL("/login", auth.options.baseURL).href },
            };
          }
          break;
        }
        case "ban":
          if (isAccountBanned(target)) return { error: "This account is already banned. Unban it before setting a new ban." };
          changes.banned = true;
          changes.banReason = banReason || null;
          changes.banExpires = banDuration ? new Date(now.getTime() + banDuration) : null;
          revokeSessions = true;
          notice = {
            subject: "Your Y4 Accounts account was banned",
            title: "Your account was banned",
            paragraphs: [
              changes.banExpires ? `You can sign in again after ${changes.banExpires.toUTCString()}.` : "An administrator permanently banned your account from signing in.",
              ...(banReason ? [`Reason: ${banReason}`] : []),
            ],
            note: "Contact your Y4 Accounts administrator if you believe this was a mistake.",
          };
          break;
        case "unban":
          changes.banned = false;
          changes.banReason = null;
          changes.banExpires = null;
          if (isAccountBanned(target)) {
            notice = {
              subject: "Your Y4 Accounts ban was lifted",
              title: "Your ban was lifted",
              paragraphs: ["An administrator restored sign-in access to your account."],
              action: { label: "Sign in to Y4 Accounts", url: new URL("/login", auth.options.baseURL).href },
            };
          }
          break;
      }

      if (Object.keys(changes).length) {
        await tx.update(user).set({ ...changes, updatedAt: now }).where(eq(user.id, id));
      }
      if (revokeSessions) {
        await tx.delete(oauthAccessToken).where(eq(oauthAccessToken.userId, id));
        await tx.delete(oauthRefreshToken).where(eq(oauthRefreshToken.userId, id));
        await tx.delete(session).where(eq(session.userId, id));
      }
      return { recipient: target.email, notice };
    });

    if (result.error) return result;
    revalidatePath("/admin");
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${id}`);
    if (operation === "profile" || operation === "verify-email" || operation === "access") revalidatePath("/account");
    if (result.notice && result.recipient) {
      try {
        await sendAccountEmail(result.recipient, result.notice);
      } catch (error) {
        console.error("[Y4 Accounts] Account access notification failed.", error);
        return { warning: "The account was updated, but its email notification could not be sent." };
      }
    }
    return {};
  } catch (error) {
    if (operation === "profile") {
      if (isUniqueViolation(error, "user_username_unique")) return { error: usernameTaken };
      if (isUniqueViolation(error, "user_email_unique")) return { error: "Another account already uses that email address." };
    }
    return { error: "Could not update this account. Try again." };
  }
}
