import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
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

    if (!process.env.DATABASE_URL?.trim()) {
      throw new Error("Set DATABASE_URL to the production PostgreSQL connection string.");
    }
  }

  const headers = [
    { key: "X-Accel-Buffering", value: "no" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];

  if (phase === PHASE_PRODUCTION_SERVER && process.env.BETTER_AUTH_URL?.startsWith("https://")) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" });
  }

  return {
    ...nextConfig,
    async headers() {
      return [
        { source: "/(.*)", headers },
        // Mail apps load the email font from their own origin.
        { source: "/email/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
      ];
    },
  };
}
