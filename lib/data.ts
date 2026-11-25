import { desc } from "drizzle-orm";
import { connection } from "next/server";

import { application, type Application } from "@/lib/db/schema";
import { db } from "@/lib/db";

const previewApplications: Application[] = [
  {
    id: "app_studio",
    name: "Y4 Studio",
    slug: "y4-studio",
    description: "The home for your creative work.",
    websiteUrl: "https://studio.y4.dev",
    clientId: "y4_live_7f2c91",
    clientSecret: "preview_secret_studio",
    status: "active",
    createdAt: new Date("2025-01-12"),
  },
  {
    id: "app_console",
    name: "Y4 Console",
    slug: "y4-console",
    description: "Tools for your product team.",
    websiteUrl: "https://console.y4.dev",
    clientId: "y4_live_24a9d8",
    clientSecret: "preview_secret_console",
    status: "active",
    createdAt: new Date("2025-02-04"),
  },
  {
    id: "app_notes",
    name: "Northstar Notes",
    slug: "northstar-notes",
    description: "A focused place to think clearly.",
    websiteUrl: "https://northstar.notes",
    clientId: "y4_live_a81e03",
    clientSecret: "preview_secret_notes",
    status: "paused",
    createdAt: new Date("2025-03-18"),
  },
];

export async function getApplications(): Promise<Application[]> {
  await connection();
  try {
    const rows = await db.select().from(application).orderBy(desc(application.createdAt));
    return rows.length ? rows : previewApplications;
  } catch {
    return previewApplications;
  }
}
