"use client";

import Link from "next/link";
import { ArrowLeftRight, CodeXml, ExternalLink, LayoutDashboard, Monitor, Settings2 } from "lucide-react";

import { AccountBrand } from "@/components/brand-mark";
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/components/ui/sidebar";

export function AccountSidebar({ isAdmin, showDeveloper, page }: {
  isAdmin: boolean;
  showDeveloper: boolean;
  page: "/account" | "/account/sessions" | "/account/developer" | "/account/switch";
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
            <Link className="gym-nav-item gym-focus" href="/account/switch" aria-current={page === "/account/switch" ? "page" : undefined} onNavigate={closeOnMobile}>
              <ArrowLeftRight className="size-5 shrink-0" aria-hidden="true" />
              Switch accounts
            </Link>
          </div>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
