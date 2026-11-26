import { AuthPage } from "@/components/auth-shell";
import type { AuthSearchParams } from "@/lib/oauth-query";

export default function RegisterPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  return <AuthPage mode="register" searchParams={searchParams} />;
}
