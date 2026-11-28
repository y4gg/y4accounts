"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, LayoutDashboard, Settings2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

const navigation = [
  {
    label: "Administration",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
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
    <nav aria-label="Admin navigation" className="grid gap-5 px-1">
      {navigation.map(({ label, items }) => (
        <div key={label}>
          <p className="px-2 pb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
          <ul className="grid gap-0.5">
            {items.map(({ href, label: title, icon: Icon }) => (
              <li key={href}>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="gym-nav-item w-full justify-start font-semibold hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-[current=page]:font-medium"
                >
                  <Link href={href} aria-current={href === pathname ? "page" : undefined} onNavigate={onNavigate}>
                    <Icon aria-hidden="true" />
                    {title}
                  </Link>
                </Button>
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
      <SidebarContent className="px-4 pt-4">
        <AdminNavigation onNavigate={isMobile ? () => setOpenMobile(false) : undefined} />
      </SidebarContent>
    </Sidebar>
  );
}

export function AdminMobileNavigation() {
  return <SidebarTrigger className="md:hidden" aria-label="Open admin navigation" />;
}
