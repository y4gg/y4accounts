import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, type Session } from "@/lib/auth";

export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
}

export function hasAdminRole(session: Session) {
  return session.user.role?.split(",").includes("admin") ?? false;
}

export function getSignedInPath(session: Session) {
  return hasAdminRole(session) ? "/admin" : "/account";
}

export async function requireSession() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return session;
}

export const requireAdminSession = cache(async () => {
  const session = await requireSession();
  if (!hasAdminRole(session)) redirect("/account");
});
