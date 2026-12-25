import "server-only";

import { eq, inArray } from "drizzle-orm";

import { allowsApplicationAccess, parseAccessList, type ApplicationAccess } from "@/lib/application-access";
import { db } from "@/lib/db";
import { oauthClient, user } from "@/lib/db/schema";

export async function canAccessApplication(clientId: unknown, userId: unknown) {
  if (typeof clientId !== "string" || typeof userId !== "string") return false;
  const [record] = await db.select({
    access: oauthClient.accessList,
    id: user.id,
    username: user.username,
    email: user.email,
    emailVerified: user.emailVerified,
  }).from(oauthClient).innerJoin(user, eq(user.id, userId)).where(eq(oauthClient.clientId, clientId));
  return !!record && allowsApplicationAccess(record.access, record);
}

export async function readApplicationAccess(
  formData: FormData,
  current: ApplicationAccess | null = null,
  connection: Pick<typeof db, "select"> = db,
) {
  const mode = formData.get("access");
  if (mode === "open") return { ok: true as const, accessList: null };
  if (mode !== "restricted") return { ok: false as const, error: "Choose who can sign in to this application." };

  const parsed = parseAccessList(String(formData.get("accessList") ?? ""));
  if (!parsed.ok) return parsed;

  const accounts = parsed.usernames.length
    ? await connection.select({ id: user.id, username: user.username }).from(user).where(inArray(user.username, parsed.usernames))
    : [];
  // Never transfer a saved grant to a different account during an unrelated edit.
  const usersByName = new Map(accounts.map(({ username, id }) => [username, id]));
  const previous = new Map(current?.accounts.map(({ username, id }) => [username, id]));
  for (const username of parsed.usernames) {
    const id = usersByName.get(username);
    if (!id || (previous.has(username) && previous.get(username) !== id)) {
      return { ok: false as const, error: `@${username} is unavailable or has changed owners. Remove it or use a verified email address.` };
    }
  }
  return { ok: true as const, accessList: { emails: parsed.emails, accounts } };
}
