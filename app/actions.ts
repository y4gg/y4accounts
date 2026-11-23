"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db, ensureDatabaseSchema } from "@/lib/db";
import { application } from "@/lib/db/schema";

function makeSlug(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createApplicationAction(formData: FormData) {
  ensureDatabaseSchema();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const websiteUrl = String(formData.get("websiteUrl") ?? "").trim();

  if (!name || !description) return { ok: false, error: "Add a name and short description." };

  const slug = `${makeSlug(name)}-${randomBytes(2).toString("hex")}`;
  try {
    await db.insert(application).values({
      id: randomUUID(),
      name,
      slug,
      description,
      websiteUrl: websiteUrl || null,
      clientId: `y4_live_${randomBytes(5).toString("hex")}`,
      clientSecret: `y4_secret_${randomBytes(18).toString("hex")}`,
      status: "active",
      createdAt: new Date(),
    });
  } catch {
    return { ok: false, error: "That application could not be created. Try again." };
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteApplicationAction(id: string) {
  ensureDatabaseSchema();
  await db.delete(application).where(eq(application.id, id));
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateProfileAction(formData: FormData) {
  // Profile writes are intentionally kept server-side so the account screen can later
  // be connected to the Better Auth session without moving its form contract.
  const name = String(formData.get("name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  if (!name) return { ok: false, error: "Your name is required." };
  return { ok: true, name, timezone };
}
