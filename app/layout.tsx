import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { Host_Grotesk } from "next/font/google";

import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-host-grotesk",
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  title: "Account",
  description: "One account for every y4 app.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`antialiased ${hostGrotesk.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
