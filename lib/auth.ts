import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, freshSessionMiddleware, getAuthoritativeSessionFromCtx } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";

import { sendVerificationEmail } from "@/lib/email";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { socialProviderNames, type SocialProvider } from "@/lib/social-auth";

const baseURL = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000");

function oauthCredentials(clientId: string | undefined, clientSecret: string | undefined) {
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

const socialProviders = {
  github: oauthCredentials(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET),
  google: oauthCredentials(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET),
  discord: oauthCredentials(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_CLIENT_SECRET),
};

export const enabledSocialProviders = (Object.keys(socialProviderNames) as SocialProvider[])
  .filter((provider) => !!socialProviders[provider]);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    transaction: true,
  }),
  appName: "Y4 Accounts",
  baseURL: baseURL.href,
  secret: process.env.BETTER_AUTH_SECRET ?? "y4-accounts-local-development-secret-change-me",
  trustedOrigins: [baseURL.origin],
  socialProviders,
  account: {
    accountLinking: { disableImplicitLinking: true },
    encryptOAuthTokens: true,
  },
  onAPIError: {
    errorURL: new URL("/login", baseURL).href,
  },
  emailAndPassword: {
    enabled: true,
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
      if (credential?.password) {
        throw new APIError("BAD_REQUEST", { message: "Enter your password to delete your account." });
      }
    }),
  },
  plugins: [
    twoFactor(),
    passkey({
      rpID: baseURL.hostname,
      origin: baseURL.origin,
      authenticatorSelection: { userVerification: "required" },
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;
