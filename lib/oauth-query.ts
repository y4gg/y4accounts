import "server-only";

import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";

import { auth } from "@/lib/auth";

export type AuthSearchParams = Record<string, string | string[] | undefined>;

export async function getVerifiedOAuthQuery(searchParams: AuthSearchParams) {
  if (!searchParams.sig || !searchParams.ba_param) return null;

  const names = new Set(["sig", "ba_param", ...[searchParams.ba_param].flat()]);
  const query = new URLSearchParams();
  for (const [name, values] of Object.entries(searchParams)) {
    if (!names.has(name) || values === undefined) continue;
    for (const value of [values].flat()) query.append(name, value);
  }

  const { secret } = await auth.$context;
  return await verifyOAuthQueryParams(query.toString(), secret) ? query : null;
}
