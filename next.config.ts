import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/dashboard", destination: "/admin", permanent: false },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_SERVER) {
    const issuer = URL.parse(process.env.BETTER_AUTH_URL ?? "");
    const loopback = issuer && ["localhost", "127.0.0.1", "[::1]"].includes(issuer.hostname);
    if (!issuer || issuer.href !== `${issuer.origin}/` ||
        (issuer.protocol !== "https:" && !(issuer.protocol === "http:" && loopback))) {
      throw new Error("Set BETTER_AUTH_URL to the public HTTPS origin of Y4 Accounts.");
    }

    if ((process.env.BETTER_AUTH_SECRET?.trim().length ?? 0) < 32) {
      throw new Error("Set BETTER_AUTH_SECRET to a random secret of at least 32 characters.");
    }
  }

  return nextConfig;
}
