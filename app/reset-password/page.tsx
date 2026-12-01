import Link from "next/link";
import type { Metadata } from "next";

import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Button } from "@/components/ui/button";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";

export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  const login = oauthQuery ? `/login?${oauthQuery}` : "/login";
  const token = !params.error && typeof params.token === "string" ? params.token : "";

  return (
    <AuthShell
      title={token ? "Choose a new password" : "Password reset link unavailable"}
      description={token ? "After you reset your password, sign in again using your new password." : "Return to sign in and request a new password reset link."}
      footer={<Button asChild variant="link" className="h-auto p-0"><Link href={login}>Back to sign in</Link></Button>}
    >
      {token ? <ResetPasswordForm token={token} login={login} /> : null}
    </AuthShell>
  );
}
