import "server-only";

import { APIError, createAuthEndpoint, dispatchAuthEndpoint, formCsrfMiddleware } from "better-auth/api";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { emailOTP } from "better-auth/plugins/email-otp";
import { magicLink } from "better-auth/plugins/magic-link";
import { z } from "zod";

import { sendAccountEmail } from "@/lib/email";

const expiryMinutes = 5;

export function emailSignInCode() {
  return emailOTP({
    disableSignUp: true,
    storeOTP: "hashed",
    expiresIn: expiryMinutes * 60,
    async sendVerificationOTP({ email, otp, type }) {
      if (type !== "sign-in") return;
      await sendAccountEmail(email, {
        subject: "Your Y4 Accounts sign-in code",
        paragraphs: [
          `Enter this code to sign in: ${otp}`,
          `The code expires in ${expiryMinutes} minutes. You can ignore this message if you didn’t request it.`,
        ],
      });
    },
  });
}

export function emailSignInLink(issuer: string) {
  const plugin = magicLink({
    disableSignUp: true,
    storeToken: "hashed",
    expiresIn: expiryMinutes * 60,
    async sendMagicLink({ email, token, metadata }, ctx) {
      if (!ctx) return;
      const account = await ctx.context.internalAdapter.findUserByEmail(email);
      if (!account) return;

      const url = new URL("/login/magic-link", issuer);
      const query = metadata?.oauthQuery;
      if (typeof query === "string" && await verifyOAuthQueryParams(query, ctx.context.secret)) url.search = query;
      if (metadata?.switchingAccount === true) url.searchParams.set("switch", "true");
      url.searchParams.set("token", token);

      await ctx.context.runInBackgroundOrAwait(sendAccountEmail(account.user.email, {
        subject: "Your Y4 Accounts sign-in link",
        paragraphs: [
          "Open this link to confirm your sign-in.",
          `The link expires in ${expiryMinutes} minutes. You can ignore this message if you didn’t request it.`,
        ],
        action: { label: "Open sign-in link", url: url.href },
      }));
    },
  });

  return {
    ...plugin,
    endpoints: {
      ...plugin.endpoints,
      // Redeem from a same-origin POST so email previews leave the token unused.
      confirmMagicLink: createAuthEndpoint("/magic-link/confirm", {
        method: "POST",
        body: z.object({ token: z.string().min(1).max(128), oauth_query: z.string().optional() }),
        use: [formCsrfMiddleware],
      }, async (ctx) => {
        const response = await dispatchAuthEndpoint(plugin.endpoints.magicLinkVerify, {
          context: ctx.context,
          headers: ctx.headers,
          request: ctx.request,
          method: "GET",
          query: { token: ctx.body.token, errorCallbackURL: "/login/magic-link" },
          asResponse: true,
        });
        if (!(response instanceof Response)) throw new APIError("INTERNAL_SERVER_ERROR");
        const location = response.headers.get("location");
        const redirect = location ? new URL(location, issuer) : null;
        if (redirect?.origin === issuer && redirect.pathname === "/login/magic-link" && redirect.searchParams.has("error")) {
          throw new APIError("BAD_REQUEST", { code: "INVALID_TOKEN", message: "This sign-in link has expired or already been used." });
        }
        return response;
      }),
    },
    rateLimit: [{ pathMatcher: (path: string) => path === "/sign-in/magic-link" || path === "/magic-link/confirm", window: 60, max: 5 }],
  };
}
