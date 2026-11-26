import { AuthPage } from "@/components/auth-shell";
import type { AuthSearchParams } from "@/lib/oauth-query";

export default function LoginPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  return <AuthPage mode="login" searchParams={searchParams} />;
}
