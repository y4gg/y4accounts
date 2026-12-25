import type { ReactNode } from "react";

import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";

export function SessionManagementCard({ recentHours, rows, footer }: {
  recentHours: number;
  rows: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Section className="border-t-0 pt-0">
      <SectionHeader>
        <SectionTitle><h2>Signed-in devices</h2></SectionTitle>
        <SectionDescription>Sessions with recorded activity in the past {recentHours} hours are marked Active.</SectionDescription>
      </SectionHeader>
      <SectionContent className="@container/sessions space-y-3">
        <ul className="divide-y">{rows}</ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">{footer}</div>
      </SectionContent>
    </Section>
  );
}

export function SessionRowLayout({ icon, children, action }: {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="grid items-start gap-2 py-3 first:pt-0 last:pb-0 @sm/sessions:grid-cols-[minmax(0,1fr)_auto] @sm/sessions:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon}
        <div className="min-w-0 space-y-0.5 wrap-anywhere">{children}</div>
      </div>
      {action ? (
        <div className="ms-8 justify-self-start @sm/sessions:ms-0 @sm/sessions:self-center @sm/sessions:justify-self-end">
          {action}
        </div>
      ) : null}
    </li>
  );
}
