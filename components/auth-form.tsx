"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleAlert, Eye, EyeOff, LoaderCircle } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, followAuthRedirect } from "@/lib/auth-client";

type AuthMode = "login" | "register";

export function AuthForm({ mode, oauthSignIn, promptCreate }: {
  mode: AuthMode;
  oauthSignIn: boolean;
  promptCreate: boolean;
}) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsPending(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    const result = isRegister
      ? await authClient.signUp.email({ name, email, password, callbackURL: "/" })
      : await authClient.signIn.email({ email, password, rememberMe: formData.get("remember") === "on", callbackURL: "/" });

    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Check your details and try again.");
      setIsPending(false);
      return;
    }

    if (oauthSignIn) {
      const continuation = promptCreate ? await authClient.oauth2.continue({ created: true }) : result;
      if (followAuthRedirect(continuation.data)) return;
      setError("Sign-in could not continue. Return to your app and start again.");
      setIsPending(false);
      return;
    }

    window.location.assign("/");
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      {isRegister ? (
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" placeholder="Ada Lovelace" autoComplete="name" required />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          {!isRegister ? (
            <Link className="text-xs underline-offset-4 hover:underline" href="/login?forgot=true">
              Forgot password?
            </Link>
          ) : null}
        </div>
        <div className="relative">
          <Input
            className="pr-11"
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            minLength={8}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-0.5 right-0.5 text-muted-foreground"
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </div>
      {!isRegister ? (
        <div className="flex items-center gap-2">
          <Checkbox id="remember" name="remember" />
          <Label htmlFor="remember" className="font-normal">Keep me signed in</Label>
        </div>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? <LoaderCircle className="animate-spin" /> : null}
        {isPending ? "Working…" : isRegister ? "Create account" : "Sign in"}
      </Button>
    </form>
  );
}
