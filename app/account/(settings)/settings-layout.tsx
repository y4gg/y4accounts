import type { ReactNode } from "react";

import { SettingRow } from "@/components/ui/section";

export function AccountSettingsLayout({ profile, security, sessions, deleteAccount }: {
  profile: ReactNode;
  security: ReactNode;
  sessions: ReactNode;
  deleteAccount: ReactNode;
}) {
  return (
    <>
      {profile}
      {security}
      {sessions}
      <section className="segments">
        <SettingRow title={<h2>Delete account</h2>} detail="Delete your identity and all account data.">
          {deleteAccount}
        </SettingRow>
      </section>
    </>
  );
}
