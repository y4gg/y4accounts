"use client";

import Link from "next/link";
import { ExternalLink, LayoutDashboard, LogIn, Settings2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/components/ui/sidebar";

export function AccountSidebar({ isAdmin }: { isAdmin: boolean }) {
  const { setOpenMobile, isMobile } = useSidebar();
  const closeOnMobile = isMobile ? () => setOpenMobile(false) : undefined;

  return (
    <Sidebar className="y4-account-sidebar">
      <SidebarHeader className="y4-account-sidebar-header px-5 pt-6 pb-6">
        <BrandMark />
      </SidebarHeader>
      <SidebarContent className="px-4 pt-4">
        <nav aria-label="Account navigation" className="y4-account-nav grid">
          <Button asChild variant="ghost" size="sm" className="w-full" aria-current="page">
            <Link href="/account" onNavigate={closeOnMobile}>
              <Settings2 aria-hidden="true" />
              Account settings
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="w-full">
            <a href="https://y4.gg" target="_blank" rel="noreferrer" onClick={closeOnMobile}>
              <ExternalLink aria-hidden="true" />
              Y4 websites
            </a>
          </Button>
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link href="/login?switch=true" onNavigate={closeOnMobile}>
              <LogIn aria-hidden="true" />
              Sign in another account
            </Link>
          </Button>
          {isAdmin ? (
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/admin" onNavigate={closeOnMobile}>
                <LayoutDashboard aria-hidden="true" />
                Admin dashboard
              </Link>
            </Button>
          ) : null}
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
