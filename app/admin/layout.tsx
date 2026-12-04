import { AdminSidebar } from "@/components/admin-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user: { id, name, email } } = await requireAdminSession();

  return (
    <SidebarProvider>
      <AdminSidebar currentAccount={{ id, name, email }} />
      <main className="@container/admin mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
        {children}
      </main>
    </SidebarProvider>
  );
}
