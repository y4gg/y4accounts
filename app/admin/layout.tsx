import { BrandMark } from "@/components/brand-mark";
import { AdminMobileNavigation, AdminSidebar } from "@/components/admin-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminSession();

  return (
    <SidebarProvider>
      <AdminSidebar />
      <main className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6 md:py-8 lg:px-8">
        <header className="sticky top-0 z-20 -mx-4 flex min-h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <AdminMobileNavigation />
          <div className="md:hidden"><BrandMark /></div>
        </header>
        {children}
      </main>
    </SidebarProvider>
  );
}
