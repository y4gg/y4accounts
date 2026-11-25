"use client";

import { useState, useTransition } from "react";
import { CircleAlert, CircleCheck, Monitor, Smartphone } from "lucide-react";

import { updateProfileAction } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function ProfileSettings({ initialName, initialEmail }: { initialName: string; initialEmail: string }) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const initials = initialName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await updateProfileAction(formData);
      setFeedback({
        ok: result.ok,
        message: result.ok ? "Changes saved." : (result.error ?? "Changes could not be saved."),
      });
    });
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,1fr)]">
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle><h2>Profile details</h2></CardTitle>
            <CardDescription>These details are shown anywhere your Y4 identity appears.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-3">
              <Avatar aria-hidden="true" size="lg">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 text-sm">
                <p className="break-words font-medium">{initialName}</p>
                <p className="text-muted-foreground">Personal account</p>
              </div>
            </div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
              <div className="grid gap-2">
                <Label htmlFor="profile-name">Full name</Label>
                <Input id="profile-name" name="name" autoComplete="name" defaultValue={initialName} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-email">Email address</Label>
                <Input id="profile-email" type="email" defaultValue={initialEmail} disabled />
              </div>
              <div className="col-span-full grid gap-2">
                <Label htmlFor="profile-timezone">Timezone</Label>
                <NativeSelect id="profile-timezone" name="timezone" defaultValue="Europe/Berlin">
                  <NativeSelectOption value="Europe/Berlin">Berlin (UTC +01:00)</NativeSelectOption>
                  <NativeSelectOption value="America/New_York">New York (UTC -05:00)</NativeSelectOption>
                  <NativeSelectOption value="Asia/Tokyo">Tokyo (UTC +09:00)</NativeSelectOption>
                </NativeSelect>
              </div>
              {feedback ? (
                <Alert className="col-span-full" role={feedback.ok ? "status" : "alert"} variant={feedback.ok ? "default" : "destructive"}>
                  {feedback.ok ? <CircleCheck /> : <CircleAlert />}
                  <AlertDescription>{feedback.message}</AlertDescription>
                </Alert>
              ) : null}
              <div className="col-span-full flex justify-end">
                <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save changes"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle><h2>Security</h2></CardTitle>
            <CardDescription>Keep your account protected with a few simple controls.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Password</p>
                <p className="text-xs text-muted-foreground">Last changed 2 months ago</p>
              </div>
              <Button type="button" variant="outline" size="sm">Change</Button>
            </div>
            <div className="flex items-center justify-between gap-4 pt-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Two-factor authentication</p>
                <p className="text-xs text-muted-foreground">Add an extra layer of protection.</p>
              </div>
              <Button type="button" variant="outline" size="sm">Set up</Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle><h2>Active sessions</h2></CardTitle>
            <CardDescription>Devices currently signed in to your account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid gap-4">
              <li className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Monitor aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">Chrome on macOS</p>
                    <Badge variant="secondary">Current</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Berlin, Germany · Just now</p>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Smartphone aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Safari on iPhone</p>
                  <p className="text-xs text-muted-foreground">Berlin, Germany · 2 days ago</p>
                </div>
              </li>
            </ul>
            <Button type="button" variant="outline" className="w-full">Sign out other sessions</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle><h2>Danger zone</h2></CardTitle>
            <CardDescription>Delete your identity and all account data.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="destructive">Delete account</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
