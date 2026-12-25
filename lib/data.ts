import { desc, gt, sql } from "drizzle-orm";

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
  return listApplications(user.id);
}

async function listApplications(developerId?: string): Promise<ApplicationSummary[] | null> {
  try {
    const rows = await db.select({
      id: oauthClient.id,
      name: oauthClient.name,
      clientId: oauthClient.clientId,
      uri: oauthClient.uri,
      redirectUris: oauthClient.redirectUris,
      createdAt: oauthClient.createdAt,
      disabled: oauthClient.disabled,
      skipConsent: oauthClient.skipConsent,
      restricted: sql<boolean>`${oauthClient.accessList} is not null`,
      ...(developerId === undefined ? { accessList: oauthClient.accessList } : {}),
      tokenEndpointAuthMethod: oauthClient.tokenEndpointAuthMethod,
      metadata: oauthClient.metadata,
      canRotateSecret: clientCanRotateSecret,
    }).from(oauthClient)
      .where(developerId === undefined ? undefined : developerApplicationCondition(developerId))
      .orderBy(desc(oauthClient.createdAt));
    return rows.map(({ accessList, ...client }) => ({
      ...client,
      accessList: accessList ? [...accessList.emails, ...accessList.accounts.map(({ username }) => `@${username}`)] : undefined,
    }));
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
