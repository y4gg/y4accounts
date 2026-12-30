import { InfiniteSans } from "@byinfinite/font/sans";
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";

import "./globals.css";

export const metadata: Metadata = {
  title: "Account",
  description: "One account for every y4 app.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`antialiased ${InfiniteSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
