import "server-only";

import { and, desc, eq, gt } from "drizzle-orm";
import { userAgentFromString } from "next/server";

import { db } from "@/lib/db";
import { session } from "@/lib/db/schema";

// Better Auth records session refreshes at most once per day.
export const recentSessionHours = 48;

export type AccountSession = Awaited<ReturnType<typeof getAccountSessions>>[number];

export async function getAccountSessions(userId: string, currentSessionId: string) {
  const now = new Date();
  const recentSince = new Date(now.getTime() - recentSessionHours * 60 * 60 * 1000);
  const entries = await db.select({
    id: session.id,
    userAgent: session.userAgent,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  }).from(session)
    .where(and(eq(session.userId, userId), gt(session.expiresAt, now)))
    .orderBy(desc(eq(session.id, currentSessionId)), desc(session.updatedAt), desc(session.createdAt));

  return entries.map((entry) => {
    const { browser, os, device } = userAgentFromString(entry.userAgent ?? "");
    return {
      id: entry.id,
      current: entry.id === currentSessionId,
      recent: entry.updatedAt >= recentSince,
      device: [browser.name, os.name].filter(Boolean).join(" on ") || "Unknown device",
      mobile: device.type === "mobile" || device.type === "tablet",
      signedInAt: entry.createdAt.toISOString(),
      lastActiveAt: entry.updatedAt.toISOString(),
    };
  });
}
