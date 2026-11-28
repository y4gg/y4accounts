import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { Barlow_Semi_Condensed } from "next/font/google";

import "./globals.css";

const barlowSemiCondensed = Barlow_Semi_Condensed({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-barlow-semi-condensed",
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  title: "Y4 Accounts",
  description: "Identity infrastructure for every app you build.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${barlowSemiCondensed.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
