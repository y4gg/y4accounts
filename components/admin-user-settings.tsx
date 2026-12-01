"use client";

import { useState, useTransition } from "react";

import { manageUserAction } from "@/app/admin/users/actions";
import { AccountActionDialog } from "@/components/account-action-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminUser } from "@/lib/admin-users";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const selectClassName = "gym-focus h-10 rounded-lg border border-input bg-background px-2.5 text-sm sm:h-8";

export function AdminUserSettings({ user, isAdmin, isSelf, banned }: {
  user: AdminUser;
  isAdmin: boolean;
  isSelf: boolean;
  banned: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  async function save(operation: Parameters<typeof manageUserAction>[1], data: FormData, message: string) {
    setFeedback(null);
    const result = await manageUserAction(user.id, operation, data);
    if (!result.error) setFeedback({ message: result.warning ?? message, error: !!result.warning });
    return result.error;
  }

  function submit(event: React.FormEvent<HTMLFormElement>, operation: "profile" | "access", message: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const error = await save(operation, data, message);
        if (error) setFeedback({ message: error, error: true });
      } catch {
        setFeedback({ message: "Could not save your changes. Try again.", error: true });
      }
    });
  }

  return (
    <div className="grid gap-4">
      {feedback ? <Alert role={feedback.error ? "alert" : "status"} variant={feedback.error ? "destructive" : "default"}><AlertDescription>{feedback.message}</AlertDescription></Alert> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Card className="gap-3 py-4">
            <CardHeader className="px-4 sm:px-5">
              <CardTitle><h2>Profile</h2></CardTitle>
            </CardHeader>
            <CardContent className="px-4 sm:px-5">
              <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => submit(event, "profile", "Profile saved.")}>
                <div className="grid gap-2">
                  <Label htmlFor="admin-user-name">Full name</Label>
                  <Input id="admin-user-name" name="name" defaultValue={user.name} maxLength={200} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="admin-user-email">Email address</Label>
                  <Input id="admin-user-email" name="email" type="email" key={user.email} defaultValue={user.email} maxLength={254} required disabled={isSelf} />
                </div>
                <p className="col-span-full text-xs text-muted-foreground">
                  {user.emailVerified ? "Email verified." : "Email unverified."}
                  {isSelf ? " Another administrator can change this address." : " Changing the email clears verification and signs out all sessions."}
                </p>
                <Button className="col-span-full h-10 justify-self-end sm:h-8" type="submit" disabled={pending}>Save profile</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="gap-3 py-4">
            <CardHeader className="px-4 sm:px-5">
              <CardTitle><h2>Access and sign-in</h2></CardTitle>
              {isSelf ? <CardDescription>Another administrator can change your access settings.</CardDescription> : null}
            </CardHeader>
            <CardContent className="px-4 sm:px-5">
              <form className="grid gap-3" onSubmit={(event) => submit(event, "access", "Access settings saved.")}>
                <fieldset className="grid gap-3" disabled={isSelf || pending}>
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="admin-user-role">Role</Label>
                    <select className={`${selectClassName} w-full max-w-48`} id="admin-user-role" name="role" defaultValue={isAdmin ? "admin" : "user"}>
                      <option value="user">User</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="divide-y border-y">
                    <div className="flex items-center gap-2.5 py-2.5">
                      <Checkbox id="admin-profile-locked" name="profileLocked" defaultChecked={user.profileLocked} />
                      <Label htmlFor="admin-profile-locked" className="leading-snug">Lock profile editing</Label>
                    </div>
                    <div className="flex items-start gap-2.5 py-2.5">
                      <Checkbox className="mt-0.5" id="admin-two-factor-required" name="twoFactorRequired" defaultChecked={user.twoFactorRequired} aria-describedby="admin-two-factor-help" />
                      <div className="grid gap-0.5">
                        <Label htmlFor="admin-two-factor-required" className="leading-snug">Require two-factor authentication</Label>
                        <p id="admin-two-factor-help" className="text-xs text-muted-foreground">
                          {user.twoFactorEnabled ? "User enrolled." : "The user will be prompted to enroll."}
                        </p>
                      </div>
                    </div>
                  </div>
                </fieldset>
                {!isSelf ? (
                  <>
                    <p className="text-xs text-muted-foreground">Changing the role or requiring 2FA signs out all sessions.</p>
                    <Button className="h-10 justify-self-end sm:h-8" type="submit" disabled={pending}>Save access settings</Button>
                  </>
                ) : null}
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="grid min-w-0 gap-4">
          <Card className="gap-3 py-4">
            <CardHeader className="px-4 sm:px-5"><CardTitle><h2>Account activity</h2></CardTitle></CardHeader>
            <CardContent className="grid gap-3 px-4 sm:px-5">
              <dl className="grid gap-1 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Joined</dt><dd>{dateFormat.format(user.createdAt)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Last sign-in method</dt><dd className="wrap-anywhere capitalize">{user.lastLoginMethod ?? "Unknown"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Active sessions</dt><dd className="tabular-nums">{user.activeSessions}</dd></div>
              </dl>
              {!isSelf ? (
                <AccountActionDialog
                  trigger={<Button type="button" className="h-10 justify-self-start sm:h-8" variant="outline">Revoke sessions</Button>}
                  title="Revoke all sessions?"
                  confirmLabel="Revoke sessions"
                  description={`Sign out ${user.email} from Y4 Accounts and revoke tokens issued to connected apps.`}
                  pendingLabel="Revoking…"
                  onConfirm={(data) => save("revoke", data, "Sessions revoked.")}
                />
              ) : null}
            </CardContent>
          </Card>

          <Card className="gap-3 py-4">
            <CardHeader className="px-4 sm:px-5">
              <CardTitle><h2>{banned ? "Account banned" : "Account status"}</h2></CardTitle>
              <CardDescription>
                {banned
                  ? user.banExpires ? `Banned until ${dateTimeFormat.format(user.banExpires)} UTC.` : "Permanently banned."
                  : "This account can sign in."}
              </CardDescription>
              {!isSelf ? (
                <CardAction className="self-center">
                  {banned ? (
                    <AccountActionDialog
                      trigger={<Button type="button" className="h-10 sm:h-8" variant="outline">Unban user</Button>}
                      title="Unban user?"
                      confirmLabel="Unban user"
                      description={`Restore sign-in access for ${user.email}.`}
                      pendingLabel="Unbanning…"
                      onConfirm={(data) => save("unban", data, "Ban lifted.")}
                    />
                  ) : (
                    <AccountActionDialog
                      trigger={<Button type="button" className="h-10 sm:h-8" variant="destructive">Ban user</Button>}
                      title="Ban user?"
                      confirmLabel="Ban user"
                      description={`Block sign-in for ${user.email}, end all Y4 Accounts sessions, and revoke connected-app tokens.`}
                      pendingLabel="Banning…"
                      destructive
                      onConfirm={(data) => save("ban", data, "User banned.")}
                    >
                      <div className="grid gap-2">
                        <Label htmlFor="ban-duration">Duration</Label>
                        <select id="ban-duration" className={selectClassName} name="duration" defaultValue="permanent">
                          <option value="permanent">Permanent</option>
                          <option value="1d">1 day</option>
                          <option value="7d">7 days</option>
                          <option value="30d">30 days</option>
                        </select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="ban-reason">Reason shown in email (optional)</Label>
                        <Textarea id="ban-reason" name="reason" maxLength={500} />
                      </div>
                    </AccountActionDialog>
                  )}
                </CardAction>
              ) : null}
            </CardHeader>
            {banned && user.banReason ? (
              <CardContent className="px-4 sm:px-5">
                <p className="wrap-anywhere whitespace-pre-wrap text-sm">{user.banReason}</p>
              </CardContent>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
