import Link from "next/link";

import { AuthShell, InvalidSignInRequest } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { getVerifiedOAuthQuery, type AuthSearchParams } from "@/lib/oauth-query";
import { getCurrentSession } from "@/lib/session";

export default async function AppRestrictedPage({ searchParams }: { searchParams: Promise<AuthSearchParams> }) {
  const query = await getVerifiedOAuthQuery(await searchParams);
  const callback = URL.parse(query?.get("redirect_uri") ?? "");
  if (!query || !callback) return <InvalidSignInRequest />;

  const session = await getCurrentSession();
  const account = session?.user.email ?? "This Y4 account";
  const help = session?.user.emailVerified === false
    ? "If you were invited by email, verify your address in Account settings and try again."
    : "Ask the app administrator for access or sign in with a different account.";

  return (
    <AuthShell
      title="This app is restricted"
      description={`${account} doesn’t have access to ${callback.host}. ${help}`}
    >
      <div className="grid gap-3">
        <Button asChild><Link href={`/login?${query}`}>Use a different account</Link></Button>
        <Button asChild variant="outline"><Link href="/account">Account settings</Link></Button>
      </div>
    </AuthShell>
  );
}
