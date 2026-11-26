import { redirect } from "next/navigation";

import { getCurrentSession, getSignedInPath } from "@/lib/session";

export default async function HomePage() {
  const session = await getCurrentSession();
  redirect(session ? getSignedInPath(session) : "/login");
}
