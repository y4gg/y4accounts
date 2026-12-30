import "server-only";

import { and, desc, eq, gt, ilike, isNull, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { session, user } from "@/lib/db/schema";
import { requireAdminSession } from "@/lib/session";

export const adminUserPageSize = 25;

const userFields = {
  id: user.id,
  name: user.name,
  username: user.username,
  usernameLocked: user.usernameLocked,
  email: user.email,
  emailVerified: user.emailVerified,
  role: user.role,
  banned: user.banned,
  banExpires: user.banExpires,
  banReason: user.banReason,
  profileLocked: user.profileLocked,
  twoFactorRequired: user.twoFactorRequired,
  twoFactorEnabled: user.twoFactorEnabled,
  createdAt: user.createdAt,
};

export async function listAdminUsers({ query, filter, page }: {
  query: string;
  filter: "" | "banned" | "locked" | "2fa";
  page: number;
}) {
  await requireAdminSession();
  const search = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const condition = {
    "": undefined,
    banned: and(eq(user.banned, true), or(isNull(user.banExpires), gt(user.banExpires, new Date()))),
    locked: eq(user.profileLocked, true),
    "2fa": eq(user.twoFactorRequired, true),
  }[filter];

  const rows = await db.select(userFields).from(user)
    .where(and(query ? or(ilike(user.name, search), ilike(user.username, search), ilike(user.email, search)) : undefined, condition))
    .orderBy(desc(user.createdAt), desc(user.id)).limit(adminUserPageSize + 1).offset((page - 1) * adminUserPageSize);
  return { users: rows.slice(0, adminUserPageSize), hasNextPage: rows.length > adminUserPageSize };
}

export async function getAdminUser(id: string) {
  await requireAdminSession();
  const [entry] = await db.select({
    ...userFields,
    lastLoginMethod: user.lastLoginMethod,
    activeSessions: sql<number>`(
      select count(*) from ${session}
      where ${session.userId} = ${user.id} and ${session.expiresAt} > now()
    )`.mapWith(Number),
  }).from(user).where(eq(user.id, id));
  return entry;
}

export type AdminUser = NonNullable<Awaited<ReturnType<typeof getAdminUser>>>;
