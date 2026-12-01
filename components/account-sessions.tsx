"use client";

import { LogOut, Monitor, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

export type AccountSession = {
  id: string;
  current: boolean;
  device: string;
  mobile: boolean;
  signedInAt: string;
};

export function AccountSessions({ sessions }: { sessions: AccountSession[] }) {
  const router = useRouter();
  const [pending, setPending] = useState<"current" | "other" | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  async function signOut(target: "current" | "other") {
    setPending(target);
    setFeedback(null);
    try {
      const { error } = await (target === "current" ? authClient.signOut() : authClient.revokeOtherSessions());
      if (error) {
        setFeedback({ ok: false, message: error.message || "Could not sign out. Try again." });
        return;
      }
      if (target === "current") {
        window.location.replace("/login");
        return;
      }
      setFeedback({ ok: true, message: "Other sessions signed out." });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Could not sign out. Try again." });
    } finally {
      setPending(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>Active sessions</h2></CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          {sessions.map(({ id, current, device, mobile, signedInAt }) => {
            const Icon = mobile ? Smartphone : Monitor;
            return (
              <li key={id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 space-y-0.5 wrap-anywhere">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{device}</p>
                    {current ? <Badge variant="secondary">Current</Badge> : null}
                  </div>
                  <p className="text-sm text-muted-foreground">Signed in {signedInAt}</p>
                </div>
              </li>
            );
          })}
        </ul>
        {feedback ? (
          <Alert role={feedback.ok ? "status" : "alert"} variant={feedback.ok ? "default" : "destructive"}>
            <AlertDescription>{feedback.message}</AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-1 border-t pt-2">
          <Button type="button" variant="ghost" className="h-11 justify-start gap-3 px-3" onClick={() => void signOut("other")} disabled={pending !== null || sessions.length < 2}>
            <Monitor aria-hidden="true" />
            {pending === "other" ? "Signing out…" : "Sign out other sessions"}
          </Button>
          <Button type="button" variant="ghost" className="h-11 justify-start gap-3 px-3" onClick={() => void signOut("current")} disabled={pending !== null}>
            <LogOut aria-hidden="true" />
            {pending === "current" ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
