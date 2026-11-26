import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentSession, getSignedInPath } from "@/lib/session";

export async function AuthShell({ children, mode }: { children: React.ReactNode; mode: "login" | "register" }) {
  const session = await getCurrentSession();
  if (session) redirect(getSignedInPath(session));

  const isRegister = mode === "register";

  return (
    <main className="grid min-h-svh place-items-center bg-muted px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="self-center">
          <BrandMark />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
            </CardTitle>
            <CardDescription>
              {isRegister ? "Start with a single identity for all your apps." : "Sign in to continue to your account."}
            </CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
          <CardFooter className="justify-center text-center text-sm">
            <p className="text-muted-foreground">
              {isRegister ? "Already have an account? " : "New to Y4 Accounts? "}
              <Link className="text-foreground underline underline-offset-4" href={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </CardFooter>
        </Card>
        <p className="px-4 text-center text-xs leading-relaxed text-muted-foreground">
          By continuing, you agree to the Y4 Accounts terms and privacy policy.
        </p>
      </div>
    </main>
  );
}
