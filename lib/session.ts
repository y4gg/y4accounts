import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, hasAdminRole, type Session } from "@/lib/auth";

export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
}

export function getSignedInPath(session: Session) {
  return hasAdminRole(session.user.role) ? "/admin" : "/account";
}

export async function requireSession() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return session;
}

export const requireAdminSession = cache(async () => {
  const session = await requireSession();
  if (!hasAdminRole(session.user.role)) redirect("/account");
});
