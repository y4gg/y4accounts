import { AdminMobileNavigation, AdminSidebar } from "@/components/admin-sidebar";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminSession();

  return (
    <div className="flex min-h-svh">
      <AdminSidebar />
      <main className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6 md:py-8 lg:px-8">
        <AdminMobileNavigation />
        {children}
      </main>
    </div>
  );
}
