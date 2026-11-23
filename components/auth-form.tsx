"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

import { authClient } from "@/lib/auth-client";

type AuthMode = "login" | "register";

export function AuthForm({ mode }: { mode: AuthMode }) {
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
      ? await authClient.signUp.email({ name, email, password, callbackURL: "/account" })
      : await authClient.signIn.email({ email, password, callbackURL: "/account" });

    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Check your details and try again.");
      setIsPending(false);
      return;
    }

    window.location.assign("/account");
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      {isRegister ? (
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" type="text" placeholder="Ada Lovelace" autoComplete="name" required />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
      </div>
      <div className="field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <label htmlFor="password">Password</label>
          {!isRegister ? <Link className="text-link" href="/login?forgot=true" style={{ fontSize: 11 }}>Forgot password?</Link> : null}
        </div>
        <div className="field-input">
          <input id="password" name="password" type={showPassword ? "text" : "password"} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} required />
          <button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      {!isRegister ? <label className="check"><input type="checkbox" name="remember" /> <span>Keep me signed in</span></label> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <button className="button button-primary button-full" type="submit" disabled={isPending}>
        {isPending ? <LoaderCircle size={16} className="spin" /> : null}
        {isPending ? "Working…" : isRegister ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
