"use client";

import Link from "next/link";
import { ExternalLink, LayoutDashboard, LogIn, Settings2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/components/ui/sidebar";

export function AccountSidebar({ isAdmin }: { isAdmin: boolean }) {
  const { setOpenMobile, isMobile } = useSidebar();
  const closeOnMobile = isMobile ? () => setOpenMobile(false) : undefined;

  return (
    <Sidebar className="y4-account-sidebar">
      <SidebarHeader className="y4-account-sidebar-header px-5 pt-6 pb-6">
        <BrandMark />
      </SidebarHeader>
      <SidebarContent className="px-4 pt-3">
        <nav aria-label="Account navigation" className="grid gap-1">
          <Link className="gym-nav-item gym-focus" href="/account" aria-current="page" onNavigate={closeOnMobile}>
            <Settings2 className="size-5 shrink-0" aria-hidden="true" />
            Account settings
          </Link>
          <a className="gym-nav-item gym-focus" href="https://y4.gg" target="_blank" rel="noreferrer" onClick={closeOnMobile}>
            <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
            Y4 websites
          </a>
          <Link className="gym-nav-item gym-focus" href="/login?switch=true" onNavigate={closeOnMobile}>
            <LogIn className="size-5 shrink-0" aria-hidden="true" />
            Sign in another account
          </Link>
          {isAdmin ? (
            <Link className="gym-nav-item gym-focus" href="/admin" onNavigate={closeOnMobile}>
              <LayoutDashboard className="size-5 shrink-0" aria-hidden="true" />
              Admin dashboard
            </Link>
          ) : null}
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
