import { desc, gt, type SQL } from "drizzle-orm";

import { oauthClient, session, user, type ApplicationSummary } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { clientCanRotateSecret, developerApplicationCondition } from "@/lib/oauth-applications";
import { requireAdminSession, requireDeveloperSession } from "@/lib/session";

export async function getApplications(): Promise<ApplicationSummary[] | null> {
  await requireAdminSession();
  return listApplications();
}

export async function getDeveloperApplications(): Promise<ApplicationSummary[] | null> {
  const { user } = await requireDeveloperSession();
  return listApplications(developerApplicationCondition(user.id));
}

async function listApplications(condition?: SQL): Promise<ApplicationSummary[] | null> {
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
      tokenEndpointAuthMethod: oauthClient.tokenEndpointAuthMethod,
      metadata: oauthClient.metadata,
      canRotateSecret: clientCanRotateSecret,
    }).from(oauthClient).where(condition).orderBy(desc(oauthClient.createdAt));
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
