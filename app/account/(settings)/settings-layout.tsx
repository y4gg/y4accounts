import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AccountSettingsLayout({ profile, security, sessions, deleteAccount }: {
  profile: ReactNode;
  security: ReactNode;
  sessions: ReactNode;
  deleteAccount: ReactNode;
}) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 gap-5">
        {profile}
        {security}
      </div>
      <div className="grid min-w-0 gap-5">
        {sessions}
        <Card>
          <CardHeader>
            <CardTitle><h2>Delete account</h2></CardTitle>
            <CardDescription>Delete your identity and all account data.</CardDescription>
          </CardHeader>
          <CardContent>{deleteAccount}</CardContent>
        </Card>
      </div>
    </div>
  );
}
