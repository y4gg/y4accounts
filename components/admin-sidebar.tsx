"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, KeyRound, LayoutDashboard, Settings2, Users } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

const navigation = [
  {
    label: "Administration",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/applications", label: "Applications", icon: KeyRound },
    ],
  },
  {
    label: "Personal",
    items: [
      { href: "/account", label: "Account settings", icon: Settings2 },
    ],
  },
];

function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="grid gap-6">
      {navigation.map(({ label, items }) => (
        <div key={label} className="grid gap-1">
          <p className="px-3 text-xs font-semibold text-muted-foreground">{label}</p>
          <ul className="grid gap-1">
            {items.map(({ href, label: title, icon: Icon }) => (
              <li key={href}>
                <Link
                  className="gym-nav-item gym-focus"
                  href={href}
                  aria-current={href === pathname || (href !== "/admin" && pathname.startsWith(`${href}/`)) ? "page" : undefined}
                  onNavigate={onNavigate}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{title}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar() {
  const { setOpenMobile, isMobile } = useSidebar();

  return (
    <Sidebar className="y4-account-sidebar">
      <SidebarHeader className="y4-account-sidebar-header px-5 pt-6 pb-6">
        <BrandMark />
      </SidebarHeader>
      <SidebarContent className="px-4 pt-3">
        <AdminNavigation onNavigate={isMobile ? () => setOpenMobile(false) : undefined} />
      </SidebarContent>
    </Sidebar>
  );
}

export function AdminMobileNavigation() {
  return <SidebarTrigger className="size-11 md:hidden" aria-label="Open admin navigation" />;
}
