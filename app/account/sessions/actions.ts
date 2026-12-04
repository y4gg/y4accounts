"use server";

import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";

export async function revokeAccountSessions(currentSessionId: string, target: "others" | { sessionId: string }) {
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { error: "Open Sessions in Y4 Accounts and try again." };
  }
  const current = await requireSession();
  if (current.session.id !== currentSessionId) {
    return { error: "Your current session changed. Reload the page and try again." };
  }

  if (target === "others") {
    await auth.api.revokeOtherSessions({ headers: requestHeaders });
  } else {
    const id = target?.sessionId;
    if (typeof id !== "string" || !id || id === current.session.id) {
      return { error: "Choose another session to sign out." };
    }
    const [entry] = await db.select({ token: session.token }).from(session).where(and(
      eq(session.id, id), eq(session.userId, current.user.id), gt(session.expiresAt, new Date()),
    ));
    if (entry) {
      const { status } = await auth.api.revokeSession({ headers: requestHeaders, body: { token: entry.token } });
      if (!status) return { error: "Could not sign out this session. Try again." };
    }
  }

  revalidatePath("/account");
  revalidatePath("/account/sessions");
  return {};
}
