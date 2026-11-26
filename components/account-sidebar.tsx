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
    <div className="md:hidden">
      <Sidebar className="y4-account-sidebar">
        <SidebarHeader className="y4-account-sidebar-header pt-5 pb-6">
          <BrandMark />
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label="Account navigation" className="y4-account-nav grid gap-1">
            <Button asChild variant="ghost" size="sm" className="w-full justify-start font-normal" aria-current="page">
              <Link href="/account" onNavigate={closeOnMobile}>
                <Settings2 aria-hidden="true" />
                Account settings
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="w-full justify-start font-normal">
              <a href="https://y4.gg" target="_blank" rel="noreferrer" onClick={closeOnMobile}>
                <ExternalLink aria-hidden="true" />
                Y4 websites
              </a>
            </Button>
            <Button asChild variant="ghost" size="sm" className="w-full justify-start font-normal">
              <Link href="/login?switch=true" onNavigate={closeOnMobile}>
                <LogIn aria-hidden="true" />
                Sign in another account
              </Link>
            </Button>
            {isAdmin ? (
              <Button asChild variant="ghost" size="sm" className="w-full justify-start font-normal">
                <Link href="/admin" onNavigate={closeOnMobile}>
                  <LayoutDashboard aria-hidden="true" />
                  Admin dashboard
                </Link>
              </Button>
            ) : null}
          </nav>
        </SidebarContent>
      </Sidebar>
    </div>
  );
}
