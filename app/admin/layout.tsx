import { AdminSidebar } from "@/components/admin-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminSession();

  return (
    <SidebarProvider>
      <AdminSidebar />
      <main className="@container/admin mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-4 px-4 py-5 sm:px-6 md:py-6">
        {children}
      </main>
    </SidebarProvider>
  );
}
