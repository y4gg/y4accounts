"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, KeyRound, LayoutDashboard, Settings2, Users } from "lucide-react";

import { AccountSwitcher, type AccountIdentity } from "@/components/account-switcher";
import { AccountBrand } from "@/components/brand-mark";
import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/applications", label: "Applications", icon: KeyRound },
];

function AdminNavigation({ currentAccount, onNavigate }: {
  currentAccount: AccountIdentity;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-4">
      <ul className="grid gap-1">
        {navigation.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              className="gym-nav-item gym-focus"
              href={href}
              aria-current={href === pathname || (href !== "/admin" && pathname.startsWith(`${href}/`)) ? "page" : undefined}
              onNavigate={onNavigate}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-1 border-t pt-3">
        <Link className="gym-nav-item gym-focus" href="/account" onNavigate={onNavigate}>
          <Settings2 className="size-5 shrink-0" aria-hidden="true" />
          Account settings
        </Link>
        <AccountSwitcher currentAccount={currentAccount} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}

export function AdminSidebar({ currentAccount }: { currentAccount: AccountIdentity }) {
  const { setOpenMobile, isMobile } = useSidebar();

  return (
    <Sidebar className="y4-account-sidebar md:flex md:flex-col">
      <SidebarHeader className="y4-account-sidebar-header shrink-0 px-5 py-6">
        <AccountBrand />
      </SidebarHeader>
      <SidebarContent className="px-4 pt-3">
        <AdminNavigation currentAccount={currentAccount} onNavigate={isMobile ? () => setOpenMobile(false) : undefined} />
      </SidebarContent>
    </Sidebar>
  );
}

export function AdminMobileNavigation() {
  return <SidebarTrigger className="size-11 md:hidden" aria-label="Open admin navigation" />;
}
