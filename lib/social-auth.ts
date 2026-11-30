export const socialProviderNames = {
  github: "GitHub",
  google: "Google",
  discord: "Discord",
} as const;

export type SocialProvider = keyof typeof socialProviderNames;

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
      return "Use a provider account with the same email address as your Y4 account.";
    case "email_not_found":
    case "email_not_verified":
      return "Verify your email with the provider and try again.";
    case "account_already_linked_to_different_user":
      return "This provider account is already connected to another Y4 account.";
    default:
      return action === "connect" ? "Could not connect the provider. Try again." : "Could not sign in with the provider. Try again.";
  }
}
