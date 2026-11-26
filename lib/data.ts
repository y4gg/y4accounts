import { desc } from "drizzle-orm";

import { application, type Application } from "@/lib/db/schema";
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
