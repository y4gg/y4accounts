import type { ReactNode } from "react";

import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";

export function AccountSettingsLayout({ profile, security, sessions, deleteAccount }: {
  profile: ReactNode;
  security: ReactNode;
  sessions: ReactNode;
  deleteAccount: ReactNode;
}) {
  return (
    <div>
      {profile}
      {security}
      {sessions}
      <Section>
        <SectionHeader>
          <SectionTitle><h2>Delete account</h2></SectionTitle>
          <SectionDescription>Delete your identity and all account data.</SectionDescription>
        </SectionHeader>
        <SectionContent>{deleteAccount}</SectionContent>
      </Section>
    </div>
  );
}
