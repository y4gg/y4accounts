import type { ReactNode } from "react";

import { Section, SectionHeader } from "@/components/ui/section";

export function SessionManagementLayout({ recentHours, rows, action, feedback }: {
  recentHours: number;
  rows: ReactNode;
  action: ReactNode;
  feedback?: ReactNode;
}) {
  return (
    <Section className="@container/sessions">
      <SectionHeader
        title="Signed-in devices"
        description={`Sessions with recorded activity in the past ${recentHours} hours are marked Active.`}
        action={action}
      />
      <ul className="segments">{rows}</ul>
      {feedback}
    </Section>
  );
}

export function SessionRowLayout({ icon, children, action }: {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-4">
        {icon}
        <div className="min-w-0 wrap-anywhere">{children}</div>
      </div>
      {action ? <div className="ms-15 @md/sessions:ms-0">{action}</div> : null}
    </li>
  );
}
