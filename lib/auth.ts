import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, freshSessionMiddleware, getAuthoritativeSessionFromCtx } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";
import { lastLoginMethod, multiSession } from "better-auth/plugins";
import { twoFactor } from "better-auth/plugins/two-factor";
import "server-only";
import { randomUUID } from "node:crypto";

import { sendVerificationEmail } from "@/lib/email";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createSamlIdpPlugin } from "@/lib/saml-idp";
import { socialProviderNames, type SocialProvider } from "@/lib/social-auth";

const issuer = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").origin;
const usesLoopbackHttp = issuer.startsWith("http:") && isLoopbackHost(new URL(issuer).hostname);
const configuredSecret = process.env.BETTER_AUTH_SECRET?.trim();
if (!configuredSecret && !usesLoopbackHttp) {
  throw new Error("Set BETTER_AUTH_SECRET outside local loopback development.");
}
const authSecret = configuredSecret || randomUUID();
export const oidcScopes = ["openid", "profile", "email"];

function oauthCredentials(clientId: string | undefined, clientSecret: string | undefined) {
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

const socialProviders = {
  github: oauthCredentials(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET),
  google: oauthCredentials(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET),
  discord: oauthCredentials(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_CLIENT_SECRET),
};

const samlIdpPlugin = createSamlIdpPlugin(issuer);

export const enabledSocialProviders = (Object.keys(socialProviderNames) as SocialProvider[]).filter((provider) => !!socialProviders[provider]);

function isLoopbackHost(hostname: string) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}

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
    accountLinking: { disableImplicitLinking: true },
    encryptOAuthTokens: true,
  },
  onAPIError: { errorURL: new URL("/login", issuer).href },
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
    deleteUser: { enabled: true },
    validateUserInfo({ user, source }) {
      if (source.method === "oauth" && !user.emailVerified) return { error: "email_not_verified" };
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/link-social") await freshSessionMiddleware(ctx);
      if (ctx.path !== "/delete-user" || ctx.body?.password) return;
      const currentSession = await getAuthoritativeSessionFromCtx(ctx);
      if (!currentSession) return;
      const credential = await ctx.context.internalAdapter.findCredentialAccount(currentSession.user.id);
      if (credential?.password) throw new APIError("BAD_REQUEST", { message: "Enter your password to delete your account." });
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
    // Complete password-based two-factor challenges before continuing app sign-in.
    twoFactor(),
    ...(samlIdpPlugin ? [samlIdpPlugin] : []),
    oauthProvider({
      loginPage: "/login",
      signup: { page: "/register" },
      consentPage: "/consent",
      scopes: oidcScopes,
      requireOpenId: true,
      grantTypes: ["authorization_code"],
      allowDynamicClientRegistration: false,
      clientPrivileges: ({ action, user }) => action === "create" && hasAdminRole(user?.role),
      storeClientSecret: "hashed",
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
