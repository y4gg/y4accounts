import { AppHeader } from "@/components/app-header";
import { PageMain } from "@/components/page-layout";
import { requireAdminSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user: { id, name, email } } = await requireAdminSession();

  return (
    <>
      <AppHeader
        area="Admin"
        navigation={[
          { href: "/admin", label: "Overview" },
          { href: "/admin/users", label: "Users" },
          { href: "/admin/applications", label: "Applications" },
        ]}
        crossLink={{ href: "/account", label: "Account" }}
        currentAccount={{ id, name, email }}
      />
      <PageMain>{children}</PageMain>
    </>
  );
}
