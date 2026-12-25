import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { Wix_Madefor_Display, Wix_Madefor_Text } from "next/font/google";

import "./globals.css";

const madeforText = Wix_Madefor_Text({
  subsets: ["latin"],
  variable: "--font-madefor-text",
  fallback: ["sans-serif"],
});

const madeforDisplay = Wix_Madefor_Display({
  subsets: ["latin"],
  variable: "--font-madefor-display",
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  title: "Account",
  description: "One account for every y4 app.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`antialiased ${madeforText.variable} ${madeforDisplay.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
