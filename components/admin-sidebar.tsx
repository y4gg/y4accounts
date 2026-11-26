"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, KeyRound, LayoutDashboard, PanelLeft, Settings2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  {
    label: "Administration",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/applications", label: "Applications", icon: KeyRound },
      { href: "/admin/docs", label: "Documentation", icon: BookOpen },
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
    <nav aria-label="Admin navigation" className="grid gap-5">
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
                  className="w-full justify-start font-normal hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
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
  return (
    <aside className="sticky top-0 hidden h-svh w-52 shrink-0 overflow-y-auto border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground md:block lg:w-60">
      <div className="px-2 pt-2 pb-6">
        <BrandMark />
      </div>
      <AdminNavigation />
    </aside>
  );
}

export function AdminMobileNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Open admin navigation">
            <PanelLeft aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 max-w-[calc(100%-2rem)] overflow-y-auto bg-sidebar text-sidebar-foreground" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle><BrandMark /></SheetTitle>
          </SheetHeader>
          <div className="px-3 pb-4">
            <AdminNavigation onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
