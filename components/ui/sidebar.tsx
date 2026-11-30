"use client";

import * as React from "react";
import { PanelLeft } from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider.");
  return context;
}

export function SidebarProvider({ children, className }: React.PropsWithChildren<{ className?: string }>) {
  const isMobile = useIsMobile();
  const [open, setOpen] = React.useState(true);
  const [openMobile, setOpenMobile] = React.useState(false);
  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((value) => !value);
    } else {
      setOpen((value) => !value);
    }
  }, [isMobile]);

  const value = React.useMemo(() => ({ open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar }), [
    open,
    openMobile,
    isMobile,
    toggleSidebar,
  ]);

  return (
    <SidebarContext.Provider value={value}>
      <div className={cn("group/sidebar-wrapper flex min-h-svh w-full", className)}>{children}</div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({ children, className }: React.PropsWithChildren<{ className?: string }>) {
  const { open, openMobile, setOpenMobile, isMobile } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" className={cn("w-64 max-w-[calc(100%-2rem)] bg-sidebar p-0 text-sidebar-foreground", className)}>
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Navigate between account administration pages.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      data-state={open ? "expanded" : "collapsed"}
      className={cn(
        "sticky top-0 hidden h-svh shrink-0 overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:block",
        open ? "w-72" : "w-0 overflow-hidden border-r-0",
        className,
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarTrigger({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar();

  return (
    <Button type="button" variant="outline" size="icon" className={cn("border-input hover:border-ring", className)} onClick={toggleSidebar} {...props}>
      <PanelLeft aria-hidden="true" />
      <span className="sr-only">Toggle navigation</span>
    </Button>
  );
}

export function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-3", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4", className)} {...props} />;
}
