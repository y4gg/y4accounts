import { desc, gt } from "drizzle-orm";

import { application, session, user, type Application } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/session";

export async function getApplications(): Promise<Application[] | null> {
  await requireAdminSession();
  try {
    return await db.select().from(application).orderBy(desc(application.createdAt));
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
