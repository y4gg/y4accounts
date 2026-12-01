import type { Metadata } from "next";

import { AuthErrorScreen } from "@/components/auth-shell";
import type { AuthSearchParams } from "@/lib/oauth-query";

export const metadata: Metadata = {
  title: "Sign-in error | Y4 Accounts",
  robots: { index: false },
};

function getErrorMessage(code: AuthSearchParams["error"]) {
  switch (code) {
    case "invalid_client":
      return {
        title: "App registration needs attention",
        description: "Ask the app administrator to check that the app is registered with Y4 Accounts and uses the correct client ID.",
      };
    case "client_disabled":
      return {
        title: "App sign-in is disabled",
        description: "Ask the app administrator to check the app’s registration in Y4 Accounts.",
      };
    case "invalid_redirect":
    case "invalid_redirect_uri":
      return {
        title: "App callback URL is misconfigured",
        description: "Ask the app administrator to make the app’s callback URL match the URL registered in Y4 Accounts.",
      };
    case "invalid_request":
    case "invalid_scope":
    case "unauthorized_client":
    case "unsupported_response_type":
    case "unsupported_prompt_select_account":
    case "request_not_supported":
    case "request_uri_not_supported":
    case "invalid_request_uri":
      return {
        title: "App sign-in settings need attention",
        description: "Ask the app administrator to check the app’s OpenID Connect settings and registered callback URL.",
      };
    default:
      return {
        title: "Sign-in could not continue",
        description: "Start sign-in again from your app or Y4 Accounts. If the problem persists, contact the administrator.",
      };
  }
}

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const { error } = await searchParams;
  return <AuthErrorScreen {...getErrorMessage(error)} />;
}
