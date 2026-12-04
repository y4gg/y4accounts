import { passkeyClient } from "@better-auth/passkey/client";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { emailOTPClient, lastLoginMethodClient, magicLinkClient, multiSessionClient, twoFactorClient, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: typeof window === "undefined" ? "http://localhost:3000" : window.location.origin,
  plugins: [
    oauthProviderClient(),
    twoFactorClient(),
    passkeyClient(),
    multiSessionClient(),
    lastLoginMethodClient(),
    emailOTPClient(),
    magicLinkClient(),
    usernameClient({ displayUsername: false }),
  ],
  disableDefaultFetchPlugins: true,
});

export function followAuthRedirect(data: unknown) {
  if (!data || typeof data !== "object" || !("redirect" in data) || data.redirect !== true ||
      !("url" in data) || typeof data.url !== "string") return false;

  const url = URL.parse(data.url, window.location.origin);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return false;

  window.location.assign(url.href);
  return true;
}

export async function finishSignIn(data: unknown, oauthSignIn: boolean, promptCreate: boolean) {
  if (!oauthSignIn) {
    window.location.assign("/");
    return true;
  }
  const continuation = promptCreate ? await authClient.oauth2.continue({ created: true }) : { data };
  return followAuthRedirect(continuation.data);
}

export async function finishRequiredTwoFactor(oauthSignIn: boolean, data?: unknown) {
  if (!oauthSignIn) {
    window.location.assign("/");
    return true;
  }
  if (followAuthRedirect(data)) return true;
  const continuation = await authClient.oauth2.continue({ postLogin: true });
  return followAuthRedirect(continuation.data);
}
