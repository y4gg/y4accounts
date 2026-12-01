import { desc, gt } from "drizzle-orm";

import { oauthClient, session, user, type ApplicationSummary } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/session";

export async function getApplications(): Promise<ApplicationSummary[] | null> {
  await requireAdminSession();
  try {
    return await db.select({
      id: oauthClient.id,
      name: oauthClient.name,
      clientId: oauthClient.clientId,
      uri: oauthClient.uri,
      redirectUris: oauthClient.redirectUris,
      createdAt: oauthClient.createdAt,
      disabled: oauthClient.disabled,
      skipConsent: oauthClient.skipConsent,
      metadata: oauthClient.metadata,
    }).from(oauthClient).orderBy(desc(oauthClient.createdAt));
  } catch (error) {
    console.error("Could not load applications.", error);
    return null;
  }
}

export async function getOverviewCounts() {
  await requireAdminSession();
  try {
    const [userCount, activeSessionCount] = await Promise.all([
      db.$count(user),
      db.$count(session, gt(session.expiresAt, new Date())),
    ]);
    return { userCount, activeSessionCount };
  } catch (error) {
    console.error("Could not load overview counts.", error);
    return null;
  }
}
