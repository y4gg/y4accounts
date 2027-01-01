import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { getOAuthProviderState, oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, createEmailVerificationToken, formCsrfMiddleware, freshSessionMiddleware, getAuthoritativeSessionFromCtx } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { defaultRoles, userAc } from "better-auth/plugins/admin/access";
import { jwt } from "better-auth/plugins/jwt";
import { lastLoginMethod, multiSession } from "better-auth/plugins";
import { twoFactor } from "better-auth/plugins/two-factor";
import { username } from "better-auth/plugins/username";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { after } from "next/server";
import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomUUID } from "node:crypto";

import { sendAccountEmail, sendVerificationEmail } from "@/lib/email";
import { emailSignInCode, emailSignInLink } from "@/lib/email-sign-in";
import { hasAdminRole, hasDeveloperRole, isAccountBanned, needsTwoFactor, twoFactorRequiredPath } from "@/lib/account-policy";
import { authRateLimit, rateLimitOptions } from "@/lib/auth-rate-limit";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { canAccessApplication } from "@/lib/oauth-access";
import { isLoopbackHost, validateApplicationRedirectUri } from "@/lib/oauth-callbacks";
import { socialProviderNames, type SocialProvider } from "@/lib/social-auth";
import { isValidUsername, usernameHelp, usernameLockedMessage } from "@/lib/usernames";

const issuer = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").origin;
const usesLoopbackHttp = issuer.startsWith("http:") && isLoopbackHost(new URL(issuer).hostname);
const configuredSecret = process.env.BETTER_AUTH_SECRET?.trim();
if (!configuredSecret && !usesLoopbackHttp) {
  throw new Error("Set BETTER_AUTH_SECRET outside local loopback development.");
}
const authSecret = configuredSecret || randomUUID();
export const oidcScopes = ["openid", "profile", "email"];

export function hashOAuthClientSecret(secret: string) {
  // Match Better Auth's default hashed format for existing registrations.
  return createHash("sha256").update(secret).digest("base64url");
}

const verificationPaths = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);
const emailSessionPaths = new Set(["/sign-in/email-otp", "/magic-link/verify"]);
const accountLockout = { maxFailedAttempts: 10, durationSeconds: 900 };
const pendingSessionPaths = new Set([
  ...verificationPaths,
  "/oauth2/authorize",
  "/oauth2/continue",
  "/multi-session/list-device-sessions",
  "/multi-session/set-active",
]);

function oauthCredentials(clientId: string | undefined, clientSecret: string | undefined) {
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

const socialProviders = {
  github: oauthCredentials(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET),
  google: oauthCredentials(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET),
  discord: oauthCredentials(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_CLIENT_SECRET),
};

export const enabledSocialProviders = (Object.keys(socialProviderNames) as SocialProvider[]).filter((provider) => !!socialProviders[provider]);

// Only the server-side dashboard registration can grant this privilege to a developer.
const developerRegistration = new AsyncLocalStorage<string>();

export const auth = betterAuth({
  database(options: BetterAuthOptions) {
    const adapter = drizzleAdapter(db, { provider: "pg", schema, transaction: true })(options);
    const update = adapter.update;
    adapter.update = async <T>(input: Parameters<typeof update<T>>[0]) => {
      if (input.model !== "user" || input.update.username === undefined) return update<T>(input);

      // Check both locks in the same statement as a Better Auth profile update.
      const updated = await update<T>({
        ...input,
        where: [...input.where, { field: "profileLocked", value: false }, { field: "usernameLocked", value: false }],
      });
      if (!updated) throw new APIError("FORBIDDEN", { message: "Reload Account settings before saving profile changes." });
      return updated;
    };
    return adapter;
  },
  appName: "Y4 Accounts",
  baseURL: issuer,
  secret: authSecret,
  trustedOrigins: [issuer],
  socialProviders,
  account: {
    accountLinking: {
      allowDifferentEmails: true,
      disableImplicitLinking: true,
    },
    encryptOAuthTokens: true,
  },
  onAPIError: { errorURL: new URL("/auth/error", issuer).href },
  rateLimit: rateLimitOptions,
  disabledPaths: [
    "/token", "/oauth2/create-client",
    "/is-username-available",
    "/magic-link/verify",
    "/email-otp/check-verification-otp", "/email-otp/verify-email",
    "/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password",
    "/email-otp/request-email-change", "/email-otp/change-email",
  ],
  advanced: {
    backgroundTasks: { handler: (task) => after(() => task) },
    ipAddress: {
      ipAddressHeaders: [process.env.BETTER_AUTH_IP_HEADER?.trim().toLowerCase() || "x-forwarded-for"],
      trustedProxies: process.env.BETTER_AUTH_TRUSTED_PROXIES?.split(",").map((proxy) => proxy.trim()).filter(Boolean),
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: 30 * 60,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      const resetUrl = new URL(url);
      if (!resetUrl.searchParams.get("callbackURL")) resetUrl.searchParams.set("callbackURL", "/reset-password");
      await sendAccountEmail(user.email, {
        subject: "Reset your Y4 Accounts password",
        title: "Reset your password",
        paragraphs: ["Use this link within 30 minutes to choose a new password."],
        action: { label: "Reset password", url: resetUrl.href },
        note: "You can ignore this message if you didn’t request a reset.",
      });
    },
    async onPasswordReset({ user }) {
      try {
        let verificationUrl: URL | undefined;
        if (!user.emailVerified) {
          const token = await createEmailVerificationToken(authSecret, user.email, undefined, undefined, { userId: user.id });
          verificationUrl = new URL("/api/auth/verify-email", issuer);
          verificationUrl.searchParams.set("token", token);
          verificationUrl.searchParams.set("callbackURL", "/login");
        }
        await sendAccountEmail(user.email, {
          subject: "Your Y4 Accounts password was reset",
          title: "Your password was reset",
          paragraphs: [
            "Your previous Y4 Accounts sessions were signed out.",
            ...(verificationUrl ? ["Use the link below to verify this email address for your Y4 account."] : []),
          ],
          action: verificationUrl ? { label: "Verify email address", url: verificationUrl.href } : undefined,
          note: "If you didn’t make this change, reset your password again and review your account security.",
        });
      } catch (error) {
        console.error("[Y4 Accounts] Password reset notification failed.", error);
      }
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
  },
  user: {
    additionalFields: {
      profileLocked: { type: "boolean", defaultValue: false, input: false },
      usernameLocked: { type: "boolean", defaultValue: false, input: false },
      twoFactorRequired: { type: "boolean", defaultValue: false, input: false },
    },
    deleteUser: { enabled: true },
    validateUserInfo({ user, source }) {
      if (source.method === "oauth" && !user.emailVerified) return { error: "email_not_verified" };
    },
  },
  session: {
    additionalFields: {
      twoFactorVerified: { type: "boolean", defaultValue: false, input: false },
      emailSignIn: { type: "boolean", defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        async before(session, ctx) {
          if (emailSessionPaths.has(ctx?.path ?? "")) return { data: { ...session, emailSignIn: true } };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const path = ctx.path ?? "";
      // The dashboard applies its account changes and session revocation together.
      if (path.startsWith("/admin/") && !path.startsWith("/admin/oauth2/")) throw new APIError("NOT_FOUND");
      if (path === "/email-otp/send-verification-otp") {
        if (ctx.body?.type !== "sign-in") throw new APIError("BAD_REQUEST", { message: "Choose an email sign-in code." });
        return;
      }
      if (path === "/sign-in/username") await formCsrfMiddleware(ctx);
      if (path === "/sign-up/email" && (typeof ctx.body?.username !== "string" || !ctx.body.username.trim())) {
        throw new APIError("BAD_REQUEST", { message: "Enter a username." });
      }
      if (path === "/get-session" || path === "/sign-out" || path.startsWith("/sign-in/") ||
          path.startsWith("/sign-up/") || path.startsWith("/callback/") || path.startsWith("/magic-link/") ||
          path === "/request-password-reset" || path === "/reset-password" || path === "/reset-password/:token") return;

      // The OAuth provider can resume authorization with a newly created session
      // before the browser has received its session cookie.
      const currentSession = path === "/oauth2/authorize" && ctx.context.session
        ? ctx.context.session
        : await getAuthoritativeSessionFromCtx(ctx);
      if (currentSession) {
        const { user } = currentSession;
        if (isAccountBanned(user)) throw new APIError("FORBIDDEN", { code: "BANNED_USER", message: "This account is banned." });

        if (user.profileLocked && (path === "/update-user" || path === "/change-email")) {
          throw new APIError("FORBIDDEN", { message: "An administrator has locked profile editing for this account." });
        }
        if (path === "/update-user" && ctx.body?.username !== undefined) {
          if (user.usernameLocked) throw new APIError("FORBIDDEN", { message: usernameLockedMessage });
          if (typeof ctx.body.username !== "string") throw new APIError("BAD_REQUEST", { message: usernameHelp });
        }
        if (user.twoFactorRequired && (path === "/two-factor/disable" ||
            (path === "/two-factor/enable" && (user.twoFactorEnabled || ctx.body?.method === "otp")))) {
          throw new APIError("FORBIDDEN", { message: "An administrator requires an authenticator app for this account." });
        }
        if (needsTwoFactor(currentSession)) {
          const enrolling = path === "/two-factor/enable" && !user.twoFactorEnabled;
          if (!enrolling && !pendingSessionPaths.has(path)) {
            throw new APIError("FORBIDDEN", { code: "TWO_FACTOR_REQUIRED", message: "Complete two-factor authentication to continue." });
          }
          if (currentSession.session.emailSignIn && user.twoFactorEnabled && verificationPaths.has(path)) {
            // Better Auth applies account lockout automatically when there is no session cookie.
            const factor = schema.twoFactor;
            const now = new Date();
            const deadline = new Date(now.getTime() + accountLockout.durationSeconds * 1000).toISOString();
            const expired = lte(factor.lockedUntil, now);
            const attempts = sql<number>`case when ${expired} then 1 else ${factor.failedVerificationCount} + 1 end`;
            const [attempt] = await db.update(factor).set({
              failedVerificationCount: attempts,
              lockedUntil: sql`case when (${attempts}) >= ${accountLockout.maxFailedAttempts} then ${deadline}::timestamptz else null end`,
            }).where(and(
              eq(factor.userId, user.id), or(isNull(factor.lockedUntil), expired),
            )).returning({ id: factor.id });
            if (!attempt) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many verification attempts. Try again later." });
          }
        }
        if (path === "/delete-user" && !ctx.body?.password) {
          const credential = await ctx.context.internalAdapter.findCredentialAccount(user.id);
          if (credential?.password) throw new APIError("BAD_REQUEST", { message: "Enter your password to delete your account." });
        }
      }
      if (path === "/link-social") await freshSessionMiddleware(ctx);
    }),
    after: createAuthMiddleware(async (ctx) => {
      const result = ctx.context.returned;
      if (!result || typeof result !== "object") return;
      if (ctx.path === "/oauth2/introspect" && "active" in result && result.active === true) {
        if (!("client_id" in result && "sub" in result && await canAccessApplication(result.client_id, result.sub))) {
          return ctx.json({ active: false });
        }
      }
      if (ctx.path === "/get-session" && ctx.request && "user" in result && "session" in result) {
        const currentSession = result as Parameters<typeof needsTwoFactor>[0];
        if (isAccountBanned(currentSession.user) || needsTwoFactor(currentSession)) return ctx.json(null);
      }
      if (!verificationPaths.has(ctx.path ?? "") || !("token" in result) || typeof result.token !== "string") return;

      const verifiedSession = ctx.context.newSession ?? ctx.context.session;
      if (!verifiedSession?.user.twoFactorEnabled || !needsTwoFactor(verifiedSession)) return;
      await db.transaction(async (tx) => {
        await tx.update(schema.session).set({ twoFactorVerified: true }).where(and(
          eq(schema.session.id, verifiedSession.session.id),
          eq(schema.session.userId, verifiedSession.user.id),
        ));
        if (verifiedSession.session.emailSignIn) {
          await tx.update(schema.twoFactor).set({ failedVerificationCount: 0, lockedUntil: null })
            .where(eq(schema.twoFactor.userId, verifiedSession.user.id));
        }
      });
      verifiedSession.session.twoFactorVerified = true;
    }),
  },
  plugins: [
    authRateLimit,
    lastLoginMethod({
      storeInDatabase: true,
      customResolveMethod: ({ path }) => path === "/sign-in/username" ? "username" : null,
    }),
    username({ displayUsername: false, usernameValidator: isValidUsername }),
    admin({ defaultRole: "user", roles: { ...defaultRoles, developer: userAc } }),
    jwt({
      jwt: { issuer },
      jwks: { keyPairConfig: { alg: "RS256" } },
      disableSettingJwtHeader: true,
    }),
    twoFactor({
      allowPasswordless: true,
      accountLockout,
      // Better Auth accepts the previous TOTP interval, giving expired codes 30 seconds of grace.
      totpOptions: { period: 30 },
    }),
    // Let two-factor discard provisional credential sessions before remembering an account.
    multiSession({ maximumSessions: 5 }),
    emailSignInCode(),
    emailSignInLink(issuer),
    oauthProvider({
      loginPage: "/login",
      signup: {
        page: "/register",
        // Runs after the provider validates the request, including on consent
        // and post-login continuations, before it can issue a code.
        async shouldRedirect({ user }) {
          const state = await getOAuthProviderState();
          const clientId = new URLSearchParams(state?.query).get("client_id");
          return await canAccessApplication(clientId, user.id) ? false : "/app-restricted";
        },
      },
      consentPage: "/consent",
      postLogin: {
        page: twoFactorRequiredPath,
        shouldRedirect: needsTwoFactor,
        consentReferenceId: () => undefined,
      },
      scopes: oidcScopes,
      advertisedMetadata: {
        claims_supported: [
          "sub", "iss", "aud", "exp", "iat", "sid", "scope", "azp",
          "name", "picture", "given_name", "family_name", "email", "email_verified", "preferred_username",
        ],
      },
      async customTokenResponseFields({ user, verificationValue }) {
        // Access may have changed since this authorization code was issued.
        if (!await canAccessApplication(verificationValue?.query.client_id, user?.id)) {
          throw new APIError("BAD_REQUEST", { error: "invalid_grant", error_description: "Application access denied." });
        }
        return {};
      },
      async customUserInfoClaims({ user, scopes, requestedClaims, jwt }) {
        if (!await canAccessApplication(jwt.client_id ?? jwt.azp, user.id)) {
          throw new APIError("UNAUTHORIZED", { error: "invalid_token", error_description: "Application access denied." });
        }
        if (typeof user.username === "string" && (scopes.includes("profile") || requestedClaims.includes("preferred_username"))) {
          return { preferred_username: user.username };
        }
        return {};
      },
      requireOpenId: true,
      grantTypes: ["authorization_code"],
      allowDynamicClientRegistration: false,
      clientPrivileges: ({ action, user, session }) => action === "create" && !!user &&
        (hasAdminRole(user.role) ||
          (hasDeveloperRole(user.role) && !session?.impersonatedBy && developerRegistration.getStore() === user.id)),
      storeClientSecret: { hash: hashOAuthClientSecret },
      validateRedirectUri: validateApplicationRedirectUri,
      allowInsecureRedirectUri: (url) => usesLoopbackHttp && url.protocol === "http:" && isLoopbackHost(url.hostname),
    }),
    passkey({
      rpID: new URL(issuer).hostname,
      origin: issuer,
      authenticatorSelection: { userVerification: "required" },
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;

export function registerDeveloperOAuthClient(userId: string, input: Parameters<typeof auth.api.adminCreateOAuthClient>[0]) {
  return developerRegistration.run(userId, () => auth.api.adminCreateOAuthClient(input));
}
