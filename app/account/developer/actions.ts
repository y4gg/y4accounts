"use server";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { registerApplication, rotateApplicationSecret } from "@/lib/oauth-applications";
import { requireDeveloperSession } from "@/lib/session";

export async function registerClientAction(formData: FormData) {
  const session = await requireDeveloperSession();
  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Developer in Y4 Accounts and try again." };
  }
  return registerApplication(formData, requestHeaders, session.user.id);
}

export async function rotateClientSecretAction(id: string) {
  const session = await requireDeveloperSession();
  if ((await headers()).get("origin") !== auth.options.baseURL) {
    return { ok: false as const, error: "Open Developer in Y4 Accounts and try again." };
  }
  return rotateApplicationSecret(id, session.user.id);
}
