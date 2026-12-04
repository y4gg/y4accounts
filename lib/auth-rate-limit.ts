import "server-only";

import { createHmac } from "node:crypto";
import type { BetterAuthPlugin, BetterAuthRateLimitOptions } from "better-auth";
import { APIError, createAuthMiddleware, getIP } from "better-auth/api";
import { eq, lt, lte, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { authRateLimitBucket } from "@/lib/db/schema";

const emailPaths = new Set([
  "/sign-up/email",
  "/email-otp/send-verification-otp",
  "/sign-in/magic-link",
  "/request-password-reset",
  "/send-verification-email",
]);

type Limit = { max: number; window: number };
type EndpointLimit = Limit & { method: "GET" | "POST" };

const emailIpLimit: EndpointLimit = { method: "POST", max: 10, window: 60 };
const emailRecipientLimit = { max: 5, window: 15 * 60 };
const verificationLimit: EndpointLimit = { method: "POST", max: 3, window: 10 };
const endpointLimits = new Map<string, EndpointLimit>([
  ["/sign-in/email", { method: "POST", max: 5, window: 60 }],
  ["/sign-in/email-otp", { method: "POST", max: 3, window: 60 }],
  ["/magic-link/confirm", { method: "POST", max: 5, window: 60 }],
  ["/reset-password", { method: "POST", max: 5, window: 60 }],
  ["/two-factor/verify-totp", verificationLimit],
  ["/two-factor/verify-backup-code", verificationLimit],
  ["/passkey/generate-authenticate-options", { method: "GET", max: 10, window: 60 }],
  ["/passkey/verify-authentication", { method: "POST", max: 10, window: 60 }],
]);

export const rateLimitOptions = {
  enabled: true,
  // The plugin handles these endpoints with shared counters. Better Auth applies its defaults elsewhere.
  customRules: Object.fromEntries([...emailPaths, ...endpointLimits.keys(), "/sign-in/username"].map((path) => [path, false as const])),
} satisfies BetterAuthRateLimitOptions;

const limitError = { code: "RATE_LIMITED", message: "Too many requests. Please try again later." };
const emailAddress = z.email();
const databaseNow = sql`statement_timestamp()`;
const expired = lte(authRateLimitBucket.expiresAt, databaseNow);
let nextCleanupAt = 0;

async function consumeLimit(scope: string, value: string, secret: string, { max, window }: Limit) {
  const key = createHmac("sha256", secret).update(JSON.stringify([scope, value])).digest("hex");
  const [allowed] = await db.insert(authRateLimitBucket).values({
    key,
    count: 1,
    expiresAt: sql`${databaseNow} + ${window} * interval '1 second'`,
  }).onConflictDoUpdate({
    target: authRateLimitBucket.key,
    set: {
      count: sql`case when ${expired} then 1 else ${authRateLimitBucket.count} + 1 end`,
      expiresAt: sql`case when ${expired} then excluded.expires_at else ${authRateLimitBucket.expiresAt} end`,
    },
    setWhere: or(expired, lt(authRateLimitBucket.count, max)),
  }).returning({ key: authRateLimitBucket.key });
  if (allowed) return null;

  const [bucket] = await db.select({
    retryAfter: sql<number>`greatest(1, ceil(extract(epoch from ${authRateLimitBucket.expiresAt} - ${databaseNow})))::int`,
  }).from(authRateLimitBucket).where(eq(authRateLimitBucket.key, key));
  return bucket?.retryAfter ?? 1;
}

function scheduleCleanup() {
  const now = Date.now();
  if (now < nextCleanupAt) return;
  nextCleanupAt = now + 5 * 60_000;
  after(async () => {
    try {
      await db.delete(authRateLimitBucket).where(expired);
    } catch (error) {
      console.error("[Y4 Accounts] Could not remove expired rate limits.", error);
    }
  });
}

export const authRateLimit = {
  id: "y4-auth-rate-limit",
  async onRequest(request, ctx) {
    const basePath = new URL(ctx.baseURL).pathname.replace(/\/+$/, "");
    const pathname = new URL(request.url).pathname;
    if (!pathname.startsWith(`${basePath}/`)) return;

    const path = pathname.slice(basePath.length);
    const sendsEmail = emailPaths.has(path);
    // Both identifiers authenticate the same password credential.
    const limitPath = path === "/sign-in/username" ? "/sign-in/email" : path;
    const limit = sendsEmail ? emailIpLimit : endpointLimits.get(limitPath);
    if (!limit || request.method !== limit.method) return;

    scheduleCleanup();
    const ip = getIP(request, ctx.options) ?? "unknown";
    const retryAfter = await consumeLimit(sendsEmail ? "ip:email" : `ip:${limitPath}`, ip, ctx.secret, limit);
    if (retryAfter !== null) {
      return { response: Response.json(limitError, { status: 429, headers: { "Retry-After": String(retryAfter) } }) };
    }
  },
  hooks: {
    before: [{
      matcher: (ctx) => emailPaths.has(ctx.path ?? ""),
      handler: createAuthMiddleware(async (ctx) => {
        const email = emailAddress.safeParse(ctx.body?.email);
        if (!email.success) return;

        // Check before token creation or account lookup, including for unknown addresses.
        const retryAfter = await consumeLimit("email", email.data.toLowerCase(), ctx.context.secret, emailRecipientLimit);
        if (retryAfter !== null) {
          throw new APIError("TOO_MANY_REQUESTS", limitError, { "Retry-After": String(retryAfter) });
        }
      }),
    }],
  },
} satisfies BetterAuthPlugin;
