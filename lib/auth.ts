import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";

import { sendVerificationEmail } from "@/lib/email";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const issuer = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").origin;
const usesLoopbackHttp = issuer.startsWith("http:") && isLoopbackHost(new URL(issuer).hostname);
export const oidcScopes = ["openid", "profile", "email"];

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
  secret: process.env.BETTER_AUTH_SECRET || "y4-accounts-local-development-secret-change-me",
  trustedOrigins: [issuer],
  disabledPaths: ["/token", "/oauth2/create-client"],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
  },
  plugins: [
    admin({ defaultRole: "user" }),
    jwt({
      jwt: { issuer },
      jwks: { keyPairConfig: { alg: "RS256" } },
      disableSettingJwtHeader: true,
    }),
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
  ],
});

export type Session = typeof auth.$Infer.Session;
