import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { enabledSocialProviders } from "@/lib/auth";
import { socialAuthError } from "@/lib/social-auth";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const { error } = await searchParams;

  return (
    <AuthShell mode="register">
      <AuthForm mode="register" providers={enabledSocialProviders} initialError={socialAuthError(error, "sign-in")} />
    </AuthShell>
  );
}
