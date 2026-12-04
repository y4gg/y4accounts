import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, type Session } from "@/lib/auth";
import { hasAdminRole, hasDeveloperRole, isAccountBanned, needsTwoFactor, twoFactorRequiredPath } from "@/lib/account-policy";

export async function getCurrentSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  return session && !isAccountBanned(session.user) ? session : null;
}

export function getSignedInPath(session: Session) {
  if (needsTwoFactor(session)) return twoFactorRequiredPath;
  return hasAdminRole(session.user.role) ? "/admin" : "/account";
}

export async function requireSession() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (needsTwoFactor(session)) redirect(twoFactorRequiredPath);
  return session;
}

export const requireAdminSession = cache(async () => {
  const session = await requireSession();
  if (!hasAdminRole(session.user.role)) redirect("/account");
  return session;
});

export const requireDeveloperSession = cache(async () => {
  const session = await requireSession();
  if (!hasDeveloperRole(session.user.role) || session.session.impersonatedBy) redirect("/account");
  return session;
});
