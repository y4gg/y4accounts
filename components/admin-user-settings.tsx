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
import { UsernameField } from "@/components/username-field";
import type { AccountRole } from "@/lib/account-policy";
import type { AdminUser } from "@/lib/admin-users";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const selectClassName = "gym-well gym-focus h-11 min-w-0 rounded-xl px-3 text-base";

export function AdminUserSettings({ user, role, isSelf, banned }: {
  user: AdminUser;
  role: AccountRole;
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
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <Card>
            <CardHeader>
              <CardTitle><h2>Profile</h2></CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <form id="admin-user-profile" className="grid gap-4" onSubmit={(event) => submit(event, "profile", "Profile saved.")}>
                <div className="grid gap-2">
                  <Label htmlFor="admin-user-name">Full name</Label>
                  <Input id="admin-user-name" name="name" defaultValue={user.name} maxLength={200} required />
                </div>
                <UsernameField id="admin-user-username" key={user.username} defaultValue={user.username} autoComplete="off" />
                <div className="grid gap-2">
                  <Label htmlFor="admin-user-email">Email address</Label>
                  <Input id="admin-user-email" name="email" type="email" key={user.email} defaultValue={user.email} maxLength={254} required disabled={isSelf} />
                </div>
              </form>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" form="admin-user-profile" disabled={pending}>Save profile</Button>
                {!isSelf && !user.emailVerified ? (
                  <AccountActionDialog
                    trigger={<Button type="button" variant="outline" disabled={pending}>Verify email</Button>}
                    title="Verify email address?"
                    confirmLabel="Verify email"
                    description={`Mark ${user.email} as verified.`}
                    pendingLabel="Verifying…"
                    onConfirm={(data) => {
                      data.set("expectedEmail", user.email);
                      return save("verify-email", data, "Email verified.");
                    }}
                  />
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle><h2>Access and sign-in</h2></CardTitle>
              {isSelf ? <CardDescription>Another administrator can change your access settings.</CardDescription> : null}
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={(event) => submit(event, "access", "Access settings saved.")}>
                <fieldset className="grid min-w-0 gap-4" disabled={isSelf || pending}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Label htmlFor="admin-user-role">Role</Label>
                    <select className={`${selectClassName} w-full max-w-48`} id="admin-user-role" name="role" key={role} defaultValue={role}>
                      <option value="user">User</option>
                      <option value="developer">Developer</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="divide-y border-y">
                    <div className="flex items-center gap-2.5 py-2.5">
                      <Checkbox id="admin-username-locked" name="usernameLocked" defaultChecked={user.usernameLocked} />
                      <Label htmlFor="admin-username-locked" className="leading-snug">Lock username editing</Label>
                    </div>
                    <div className="flex items-center gap-2.5 py-2.5">
                      <Checkbox id="admin-profile-locked" name="profileLocked" defaultChecked={user.profileLocked} />
                      <Label htmlFor="admin-profile-locked" className="leading-snug">Lock profile editing</Label>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <Checkbox id="admin-two-factor-required" name="twoFactorRequired" defaultChecked={user.twoFactorRequired} aria-describedby="admin-two-factor-help" />
                        <Label htmlFor="admin-two-factor-required" className="leading-snug">Require two-factor authentication</Label>
                      </div>
                      <p id="admin-two-factor-help" className="ms-auto text-end text-sm text-muted-foreground">
                        {user.twoFactorEnabled ? "User enrolled." : "The user will be prompted to enroll."}
                      </p>
                    </div>
                  </div>
                </fieldset>
                {!isSelf ? (
                  <>
                    <p className="text-sm text-muted-foreground">Changing the role or requiring 2FA signs out all sessions.</p>
                    <Button className="justify-self-start" type="submit" disabled={pending}>Save access settings</Button>
                  </>
                ) : null}
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="grid min-w-0 gap-5">
          <Card>
            <CardHeader><CardTitle><h2>Account activity</h2></CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Joined</dt><dd>{dateFormat.format(user.createdAt)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Last sign-in method</dt><dd className="min-w-0 wrap-anywhere text-right capitalize">{user.lastLoginMethod ?? "Unknown"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Active sessions</dt><dd className="tabular-nums">{user.activeSessions}</dd></div>
              </dl>
              {!isSelf ? (
                <AccountActionDialog
                  trigger={<Button type="button" className="justify-self-start" variant="outline">Revoke sessions</Button>}
                  title="Revoke all sessions?"
                  confirmLabel="Revoke sessions"
                  description={`Sign out ${user.email} from Y4 Accounts and revoke tokens issued to connected apps.`}
                  pendingLabel="Revoking…"
                  onConfirm={(data) => save("revoke", data, "Sessions revoked.")}
                />
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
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
                      trigger={<Button type="button" variant="outline">Unban user</Button>}
                      title="Unban user?"
                      confirmLabel="Unban user"
                      description={`Restore sign-in access for ${user.email}.`}
                      pendingLabel="Unbanning…"
                      onConfirm={(data) => save("unban", data, "Ban lifted.")}
                    />
                  ) : (
                    <AccountActionDialog
                      trigger={<Button type="button" variant="destructive">Ban user</Button>}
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
              <CardContent>
                <p className="wrap-anywhere whitespace-pre-wrap text-sm">{user.banReason}</p>
              </CardContent>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
