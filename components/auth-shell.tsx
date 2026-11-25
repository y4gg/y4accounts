import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";

export function AuthShell({ children, mode }: { children: React.ReactNode; mode: "login" | "register" }) {
  const isRegister = mode === "register";

  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <BrandMark />
        <div className="aside-copy">
          <h1>One identity.<br /><em>Every surface.</em></h1>
          <p>Y4 Accounts gives your products one calm, secure place for sign-in, profiles, and access.</p>
        </div>
        <div className="aside-footer">
          <span className="signal"><span className="signal-dot" /> All systems operational</span>
          <span>Y4 / 2025</span>
        </div>
      </section>
      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-heading">
            <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
            <p>{isRegister ? "Start with a single identity for all your apps." : "Sign in to continue to your account."}</p>
          </div>
          {children}
          <p className="auth-switch">
            {isRegister ? "Already have an account? " : "New to Y4 Accounts? "}
            <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
          </p>
          <p className="legal">By continuing, you agree to the Y4 Accounts terms and privacy policy.</p>
        </div>
      </section>
    </main>
  );
}
