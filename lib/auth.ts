import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";

import { sendVerificationEmail } from "@/lib/email";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const baseURL = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000");

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  appName: "Y4 Accounts",
  baseURL: baseURL.href,
  secret: process.env.BETTER_AUTH_SECRET ?? "y4-accounts-local-development-secret-change-me",
  trustedOrigins: [baseURL.origin],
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
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/delete-user" && !ctx.body?.password) {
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
