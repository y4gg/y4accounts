"use client";

import { useState, useTransition } from "react";

import { manageUserAction } from "@/app/admin/users/actions";
import { AccountActionDialog } from "@/components/account-action-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader, SettingRow } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { UsernameField } from "@/components/username-field";
import type { AccountRole } from "@/lib/account-policy";
import type { AdminUser } from "@/lib/admin-users";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const selectClassName = "field focus-ring";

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
    <div className="grid gap-9">
      {feedback ? <Alert role={feedback.error ? "alert" : "status"} variant={feedback.error ? "destructive" : "default"}><AlertDescription>{feedback.message}</AlertDescription></Alert> : null}
      <div className="grid gap-9">
        <Section>
          <SectionHeader title="Profile" />
          <div className="segments"><div className="grid gap-5 py-5!">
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
          </div></div>
        </Section>
        <Section>
          <SectionHeader title="Access and sign-in" description={isSelf ? "Another administrator can change your access settings." : undefined} />
          <div className="segments"><div className="py-5!">
            <form className="grid gap-4" onSubmit={(event) => submit(event, "access", "Access settings saved.")}>
              <fieldset className="grid min-w-0 gap-4" disabled={isSelf || pending}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Label htmlFor="admin-user-role" className="text-base">Role</Label>
                  <select className={`${selectClassName} w-full max-w-48`} id="admin-user-role" name="role" key={role} defaultValue={role}>
                    <option value="user">User</option>
                    <option value="developer">Developer</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                {[
                  { id: "admin-username-locked", name: "usernameLocked", label: "Lock username editing", checked: user.usernameLocked },
                  { id: "admin-profile-locked", name: "profileLocked", label: "Lock profile editing", checked: user.profileLocked },
                  {
                    id: "admin-two-factor-required", name: "twoFactorRequired", label: "Require two-factor authentication", checked: user.twoFactorRequired,
                    help: user.twoFactorEnabled ? "User enrolled." : "The user will be prompted to enroll.",
                  },
                ].map(({ id, name, label, checked, help }) => (
                  <div key={id} className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <Label htmlFor={id} className="text-base">{label}</Label>
                      {help ? <p id={`${id}-help`} className="text-sm text-muted-foreground">{help}</p> : null}
                    </div>
                    <Switch id={id} name={name} defaultChecked={checked} aria-describedby={help ? `${id}-help` : undefined} />
                  </div>
                ))}
              </fieldset>
              {!isSelf ? (
                <>
                  <p className="text-sm text-muted-foreground">Changing the role or requiring 2FA signs out all sessions.</p>
                  <Button className="justify-self-start" type="submit" disabled={pending}>Save access settings</Button>
                </>
              ) : null}
            </form>
          </div></div>
        </Section>
        <Section>
          <SectionHeader title="Account activity" />
          <div className="segments"><div className="grid gap-5 py-5!">
            <dl className="grid gap-2">
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]"><dt className="text-muted-foreground">Joined</dt><dd>{dateFormat.format(user.createdAt)}</dd></div>
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]"><dt className="text-muted-foreground">Last sign-in method</dt><dd className="min-w-0 wrap-anywhere capitalize">{user.lastLoginMethod ?? "Unknown"}</dd></div>
              <div className="grid gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)]"><dt className="text-muted-foreground">Active sessions</dt><dd className="tabular-nums">{user.activeSessions}</dd></div>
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
          </div></div>
        </Section>
        <section className="segments">
          <SettingRow
            title={<h2>{banned ? "Account banned" : "Account status"}</h2>}
            detail={<>
              <p>{banned
                ? user.banExpires ? `Banned until ${dateTimeFormat.format(user.banExpires)} UTC.` : "Permanently banned."
                : "This account can sign in."}</p>
              {banned && user.banReason ? <p className="mt-1 whitespace-pre-wrap">{user.banReason}</p> : null}
            </>}
          >
            {isSelf ? null : banned ? (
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
          </SettingRow>
        </section>
      </div>
    </div>
  );
}
