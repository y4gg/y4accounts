import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, freshSessionMiddleware, getAuthoritativeSessionFromCtx } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";
import { lastLoginMethod, multiSession } from "better-auth/plugins";
import { twoFactor } from "better-auth/plugins/two-factor";
import { and, eq } from "drizzle-orm";
import "server-only";
import { randomUUID } from "node:crypto";

import { sendVerificationEmail } from "@/lib/email";
import { isAccountBanned, needsTwoFactor, twoFactorRequiredPath } from "@/lib/account-policy";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isLoopbackHost, validateApplicationRedirectUri } from "@/lib/oauth-callbacks";
import { socialProviderNames, type SocialProvider } from "@/lib/social-auth";

const issuer = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").origin;
const usesLoopbackHttp = issuer.startsWith("http:") && isLoopbackHost(new URL(issuer).hostname);
const configuredSecret = process.env.BETTER_AUTH_SECRET?.trim();
if (!configuredSecret && !usesLoopbackHttp) {
  throw new Error("Set BETTER_AUTH_SECRET outside local loopback development.");
}
const authSecret = configuredSecret || randomUUID();
export const oidcScopes = ["openid", "profile", "email"];

const verificationPaths = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);
const pendingSessionPaths = new Set([
  ...verificationPaths,
  "/two-factor/enable",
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

export function hasAdminRole(role: unknown) {
  return typeof role === "string" && role.split(",").includes("admin");
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    transaction: true,
  }),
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
  disabledPaths: ["/token", "/oauth2/create-client"],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
  },
  user: {
    additionalFields: {
      profileLocked: { type: "boolean", defaultValue: false, input: false },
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
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const path = ctx.path ?? "";
      // The dashboard applies its account changes and session revocation together.
      if (path.startsWith("/admin/") && !path.startsWith("/admin/oauth2/")) throw new APIError("NOT_FOUND");
      if (path === "/get-session" || path === "/sign-out" || path.startsWith("/sign-in/") ||
          path.startsWith("/sign-up/") || path.startsWith("/callback/")) return;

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
        if (user.twoFactorRequired && (path === "/two-factor/disable" ||
            (path === "/two-factor/enable" && (user.twoFactorEnabled || ctx.body?.method === "otp")))) {
          throw new APIError("FORBIDDEN", { message: "An administrator requires an authenticator app for this account." });
        }
        if (needsTwoFactor(currentSession) && !pendingSessionPaths.has(path)) {
          throw new APIError("FORBIDDEN", { code: "TWO_FACTOR_REQUIRED", message: "Complete two-factor authentication to continue." });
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
      if (ctx.path === "/get-session" && ctx.request && "user" in result && "session" in result) {
        const currentSession = result as Parameters<typeof needsTwoFactor>[0];
        if (isAccountBanned(currentSession.user) || needsTwoFactor(currentSession)) return ctx.json(null);
      }
      if (!verificationPaths.has(ctx.path ?? "") || !("token" in result) || typeof result.token !== "string") return;

      const verifiedSession = ctx.context.newSession ?? ctx.context.session;
      if (!verifiedSession?.user.twoFactorRequired || !verifiedSession.user.twoFactorEnabled) return;
      await db.update(schema.session).set({ twoFactorVerified: true }).where(and(
        eq(schema.session.id, verifiedSession.session.id),
        eq(schema.session.userId, verifiedSession.user.id),
      ));
      verifiedSession.session.twoFactorVerified = true;
    }),
  },
  plugins: [
    multiSession({ maximumSessions: 5 }),
    lastLoginMethod({ storeInDatabase: true }),
    admin({ defaultRole: "user" }),
    jwt({
      jwt: { issuer },
      jwks: { keyPairConfig: { alg: "RS256" } },
      disableSettingJwtHeader: true,
    }),
    twoFactor({
      allowPasswordless: true,
      // Better Auth accepts the previous TOTP interval, giving expired codes 30 seconds of grace.
      totpOptions: { period: 30 },
    }),
    oauthProvider({
      loginPage: "/login",
      signup: { page: "/register" },
      consentPage: "/consent",
      postLogin: {
        page: twoFactorRequiredPath,
        shouldRedirect: needsTwoFactor,
        consentReferenceId: () => undefined,
      },
      scopes: oidcScopes,
      requireOpenId: true,
      grantTypes: ["authorization_code"],
      allowDynamicClientRegistration: false,
      clientPrivileges: ({ action, user }) => action === "create" && hasAdminRole(user?.role),
      storeClientSecret: "hashed",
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
