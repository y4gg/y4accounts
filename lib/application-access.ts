import { z } from "zod";

import { isValidUsername } from "./usernames";

type UsernameGrant = { username: string; id: string };
export type ApplicationAccess = { emails: string[]; accounts: UsernameGrant[] };

const emailAddress = z.email().max(254);

export function parseAccessList(input: string) {
  const emails = new Set<string>();
  const usernames = new Set<string>();
  for (const raw of input.split(/[,\n]/)) {
    const entry = raw.trim().toLowerCase();
    if (!entry) continue;
    const username = entry.replace(/^@/, "");
    if (isValidUsername(username)) usernames.add(username);
    else if (emailAddress.safeParse(entry).success) emails.add(entry);
    else return { ok: false as const, error: "Enter a valid email address or Y4 username on each line." };
  }
  if (!emails.size && !usernames.size) {
    return { ok: false as const, error: "Add at least one email address or username to restrict access." };
  }
  if (emails.size + usernames.size > 500) {
    return { ok: false as const, error: "Enter up to 500 email addresses and usernames." };
  }
  return { ok: true as const, emails: [...emails], usernames: [...usernames] };
}

export function allowsApplicationAccess(access: ApplicationAccess | null, user: UsernameGrant & {
  email: string;
  emailVerified: boolean;
}) {
  if (access === null) return true;
  return (user.emailVerified && access.emails.includes(user.email.toLowerCase())) ||
    access.accounts.some(({ username, id }) => id === user.id && username === user.username);
}
