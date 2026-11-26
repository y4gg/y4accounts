"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, KeyRound, LayoutDashboard, PanelLeft, Settings2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type WorkspacePage = "overview" | "account" | "admin" | "docs";

const navigation = [
  {
    label: "Workspace",
    items: [
      { id: "overview", href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { id: "account", href: "/account", label: "Account", icon: Settings2 },
    ],
  },
  {
    label: "Developer",
    items: [
      { id: "admin", href: "/admin", label: "Applications", icon: KeyRound },
      { id: "docs", href: "/docs", label: "Documentation", icon: BookOpen },
    ],
  },
];

function WorkspaceNavigation({ active, onNavigate }: { active: WorkspacePage; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="grid gap-5">
      {navigation.map(({ label, items }) => (
        <div key={label}>
          <p className="px-2 pb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
          <ul className="grid gap-0.5">
            {items.map(({ id, href, label: title, icon: Icon }) => (
              <li key={id}>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start font-normal hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
                >
                  <Link href={href} aria-current={id === active ? "page" : undefined} onNavigate={onNavigate}>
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

export function AppSidebar({ active }: { active: WorkspacePage }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-52 shrink-0 overflow-y-auto border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground md:block lg:w-60">
      <div className="px-2 pt-2 pb-6">
        <BrandMark />
      </div>
      <WorkspaceNavigation active={active} />
    </aside>
  );
}

export function AppMobileNavigation({ active }: { active: WorkspacePage }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Open navigation">
            <PanelLeft aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 max-w-[calc(100%-2rem)] overflow-y-auto bg-sidebar text-sidebar-foreground" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle><BrandMark /></SheetTitle>
          </SheetHeader>
          <div className="px-3 pb-4">
            <WorkspaceNavigation active={active} onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
