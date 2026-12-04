import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Button } from "@/components/ui/button";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";

export const metadata: Metadata = { referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  return (
    <Suspense fallback={<AuthShell title="Reset password" description="Loading your password reset link…" />}>
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetPasswordContent({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const params = await searchParams;
  const oauthQuery = await getVerifiedOAuthQuery(params);
  const loginQuery = oauthQuery ?? new URLSearchParams(params.switch === "true" ? { switch: "true" } : undefined);
  const login = loginQuery.size ? `/login?${loginQuery}` : "/login";
  loginQuery.set("reset", "true");
  const requestReset = `/login?${loginQuery}`;
  const token = !params.error && typeof params.token === "string" ? params.token : "";

  return (
    <AuthShell
      title={token ? "Choose a new password" : "Password reset link unavailable"}
      description={token ? "Use your new password to sign in. If your email is unverified, the reset confirmation email includes a verification link." : "Reset links expire after 30 minutes and can be used once."}
      footer={<Button asChild variant="link" className="h-auto p-0"><Link href={login}>Back to sign in</Link></Button>}
    >
      {token ? (
        <ResetPasswordForm token={token} login={login} requestReset={requestReset} />
      ) : (
        <Button asChild className="h-11 w-full text-base font-semibold"><Link href={requestReset}>Request a new reset link</Link></Button>
      )}
    </AuthShell>
  );
}
