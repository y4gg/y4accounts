"use client";

import Link from "next/link";
import { CodeXml, ExternalLink, LayoutDashboard, Monitor, Settings2 } from "lucide-react";

import { AccountSwitcher, type AccountIdentity } from "@/components/account-switcher";
import { AccountBrand } from "@/components/brand-mark";
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

export function AccountSidebar({ currentAccount, isAdmin, showDeveloper, page }: {
  currentAccount?: AccountIdentity;
  isAdmin: boolean;
  showDeveloper: boolean;
  page: "/account" | "/account/sessions" | "/account/developer";
}) {
  const { setOpenMobile, isMobile } = useSidebar();
  const closeOnMobile = isMobile ? () => setOpenMobile(false) : undefined;

  return (
    <Sidebar className="y4-account-sidebar md:flex md:flex-col">
      <SidebarHeader className="y4-account-sidebar-header shrink-0 px-5 pt-6 pb-6">
        <AccountBrand />
      </SidebarHeader>
      <SidebarContent className="px-4 pt-3">
        <nav aria-label="Account navigation" className="flex flex-1 flex-col gap-4">
          <div className="grid gap-1">
            <Link className="gym-nav-item gym-focus" href="/account" aria-current={page === "/account" ? "page" : undefined} onNavigate={closeOnMobile}>
              <Settings2 className="size-5 shrink-0" aria-hidden="true" />
              Account settings
            </Link>
            <Link className="gym-nav-item gym-focus" href="/account/sessions" aria-current={page === "/account/sessions" ? "page" : undefined} onNavigate={closeOnMobile}>
              <Monitor className="size-5 shrink-0" aria-hidden="true" />
              Sessions
            </Link>
            {showDeveloper ? (
              <Link className="gym-nav-item gym-focus" href="/account/developer" aria-current={page === "/account/developer" ? "page" : undefined} onNavigate={closeOnMobile}>
                <CodeXml className="size-5 shrink-0" aria-hidden="true" />
                Developer
              </Link>
            ) : null}
            <a className="gym-nav-item gym-focus" href="https://y4.gg" target="_blank" rel="noreferrer" onClick={closeOnMobile}>
              <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
              y4 websites
            </a>
          </div>
          <div className="mt-auto grid gap-1 border-t pt-3">
            {isAdmin ? (
              <Link className="gym-nav-item gym-focus" href="/admin" onNavigate={closeOnMobile}>
                <LayoutDashboard className="size-5 shrink-0" aria-hidden="true" />
                Admin dashboard
              </Link>
            ) : null}
            {currentAccount ? (
              <AccountSwitcher currentAccount={currentAccount} onNavigate={closeOnMobile} />
            ) : <Skeleton className="h-15 w-full rounded-xl" />}
          </div>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
