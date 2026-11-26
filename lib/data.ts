import { desc } from "drizzle-orm";
import { connection } from "next/server";

import { application, type Application } from "@/lib/db/schema";
import { db } from "@/lib/db";

export async function getApplications(): Promise<Application[] | null> {
  await connection();
  try {
    return await db.select().from(application).orderBy(desc(application.createdAt));
  } catch (error) {
    console.error("Could not load applications.", error);
    return null;
  }
}
