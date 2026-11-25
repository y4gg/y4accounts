import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Y4 Accounts",
  description: "Identity infrastructure for every app you build.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
