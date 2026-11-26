"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { getCurrentSession } from "@/lib/session";

export async function updateProfileAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  if (!name) return { ok: false, error: "Your name is required." };

  const currentSession = await getCurrentSession();
  if (!currentSession) return { ok: false, error: "Sign in again before saving profile changes." };

  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, currentSession.user.id));
  revalidatePath("/account");
  return { ok: true, name, timezone };
}
