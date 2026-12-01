export const socialProviderNames = {
  github: "GitHub",
  google: "Google",
  discord: "Discord",
} as const;

export type SocialProvider = keyof typeof socialProviderNames;

export function socialAuthErrorURL(returnTo: "/login" | "/register" | "/account", provider: SocialProvider, error?: string, switchingAccount = false) {
  const params = new URLSearchParams({ provider });
  if (error) params.set("error", error);
  if (switchingAccount) params.set("switch", "true");
  return `${returnTo}?${params}`;
}

export function socialAuthSetupError(code: string | string[] | undefined, provider: string | string[] | undefined) {
  const name = typeof provider === "string" && Object.hasOwn(socialProviderNames, provider)
    ? socialProviderNames[provider as SocialProvider]
    : "the sign-in provider";
  const title = `Could not connect to ${name}`;

  switch (code) {
    case "oauth_provider_not_found":
      return { title, description: "Use another sign-in method or ask the Y4 Accounts administrator to enable this provider." };
    case "invalid_client":
    case "unauthorized_client":
      return { title, description: "Ask the Y4 Accounts administrator to check the OAuth client registration and credentials with the provider." };
    case "redirect_uri_mismatch":
    case "invalid_redirect":
    case "invalid_redirect_uri":
      return { title, description: "Ask the Y4 Accounts administrator to check that the callback URL matches the one registered with the provider." };
    case "invalid_scope":
    case "issuer_mismatch":
      return { title, description: "Ask the Y4 Accounts administrator to check the provider’s OAuth settings, or use another sign-in method." };
    case "invalid_code":
      return { title, description: "Start again. If the problem persists, ask the Y4 Accounts administrator to check the provider’s OAuth credentials and callback URL." };
    default:
      return null;
  }
}

export function socialAuthError(code: string | string[] | undefined, action: "sign-in" | "connect") {
  if (!code) return "";

  switch (code) {
    case "BANNED_USER":
      return "This account is banned. Contact an administrator if you believe this is an error.";
    case "access_denied":
      return "Authorization was canceled. Try again to continue.";
    case "account_not_linked":
      return "Sign in with your existing method, then connect this provider in Account settings.";
    case "email_does_not_match":
      return "Use a provider account with the same email address as your y4 account.";
    case "email_not_found":
    case "email_not_verified":
      return "Verify your email with the provider and try again.";
    case "account_already_linked_to_different_user":
      return "This provider account is already connected to another y4 account.";
    default:
      return action === "connect" ? "Could not connect the provider. Try again." : "Could not sign in with the provider. Try again.";
  }
}
