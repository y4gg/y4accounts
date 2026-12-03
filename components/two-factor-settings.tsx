"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { toDataURL } from "qrcode";
import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Step =
  | { name: "setup" | "manage" | "disable" | "regenerate" }
  | { name: "verify"; setupKey: string; qrCode: string | null; codes: string[] }
  | { name: "recovery"; codes: string[]; result?: unknown };

const copy = {
  setup: {
    title: "Set up two-factor authentication",
    description: "Connect an authenticator app to your Y4 account.",
    action: "Continue",
  },
  verify: {
    title: "Connect your authenticator app",
    description: "Scan the QR code or enter the setup key in your app, then enter the six-digit code it generates.",
    action: "Enable two-factor authentication",
  },
  recovery: {
    title: "Save your recovery codes",
    description: "Store these codes somewhere safe. Each code can be used once to sign in if you lose access to your authenticator app.",
  },
  manage: {
    title: "Two-factor authentication",
    description: "An authenticator code is required when you sign in with your password.",
  },
  disable: {
    title: "Turn off two-factor authentication?",
    description: "Enter your password to stop requiring an authenticator code at sign-in.",
    action: "Turn off two-factor authentication",
  },
  regenerate: {
    title: "Generate new recovery codes",
    description: "Enter your password to replace your current recovery codes.",
    action: "Generate codes",
  },
};

export function TwoFactorSettings({ enabled, required, hasPassword, onEnrollmentComplete }: {
  enabled: boolean;
  required: boolean;
  hasPassword: boolean;
  onEnrollmentComplete?: (data: unknown) => Promise<boolean>;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const content = step && copy[step.name];
  const stepName = step?.name;

  useEffect(() => {
    if (stepName === "recovery") dialogTitle.current?.focus();
  }, [stepName]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!step) return;
    const data = new FormData(event.currentTarget);
    const password = hasPassword ? String(data.get("password") ?? "") : undefined;
    setError("");
    setPending(true);

    try {
      switch (step.name) {
        case "setup": {
          const result = await authClient.twoFactor.enable({ password, method: "totp" });
          if (result.error || !result.data || !("totpURI" in result.data)) {
            setError(result.error?.message || "Setup could not start. Try again.");
            return;
          }
          const { totpURI, backupCodes } = result.data;
          const setupKey = new URL(totpURI).searchParams.get("secret") ?? "";
          const qrCode = await toDataURL(totpURI, { width: 192 }).catch(() => null);
          setStep({ name: "verify", setupKey, qrCode, codes: backupCodes });
          break;
        }
        case "verify": {
          const { data: result, error } = await authClient.twoFactor.verifyTotp({ code: String(data.get("code")) });
          if (error) {
            setError(error.message || "That code could not be verified. Try again.");
            return;
          }
          setStep({ name: "recovery", codes: step.codes, result });
          if (!onEnrollmentComplete) router.refresh();
          break;
        }
        case "disable": {
          const { error } = await authClient.twoFactor.disable({ password });
          if (error) {
            setError(error.message || "Two-factor authentication could not be turned off.");
            return;
          }
          setStep(null);
          router.refresh();
          break;
        }
        case "regenerate": {
          const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
          if (error || !data) {
            setError(error?.message || "Recovery codes could not be generated.");
            return;
          }
          setStep({ name: "recovery", codes: data.backupCodes });
          break;
        }
      }
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function finishEnrollment(result: unknown) {
    setPending(true);
    setError("");
    try {
      if (await onEnrollmentComplete?.(result)) return;
    } catch {
      // Keep the recovery codes visible so the user can retry after saving them.
    } finally {
      setPending(false);
    }
    setError("Sign-in could not continue. Save your recovery codes, then return to your app and start again.");
  }

  const finishingEnrollment = step?.name === "recovery" && !!onEnrollmentComplete;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
      <div className="space-y-1">
        <p className="font-semibold">Two-factor authentication</p>
        {enabled ? <p className="text-sm text-muted-foreground">{required ? "Required by an administrator" : "On (authenticator app)"}</p> : null}
      </div>
      <Dialog open={step !== null} onOpenChange={(open) => {
        if (!pending && !finishingEnrollment) {
          setError("");
          setStep(open ? { name: enabled ? "manage" : "setup" } : null);
        }
      }}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline">{enabled ? "Manage" : "Set up"}</Button>
        </DialogTrigger>
        <DialogContent showCloseButton={!pending && !finishingEnrollment}>
          {step && content ? (
            <>
              <DialogHeader>
                <DialogTitle ref={dialogTitle} tabIndex={step.name === "recovery" ? -1 : undefined}>{content.title}</DialogTitle>
                <DialogDescription>{step.name === "manage" && required ? "An administrator requires two-factor authentication at sign-in." : content.description}</DialogDescription>
              </DialogHeader>
              {step.name === "manage" ? (
                <div className="grid gap-2 sm:justify-items-start">
                  <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal py-2" onClick={() => setStep({ name: "regenerate" })}>Generate new recovery codes</Button>
                  {!required ? <Button type="button" variant="outline" className="h-auto min-h-9 whitespace-normal py-2" onClick={() => setStep({ name: "disable" })}>Turn off two-factor authentication</Button> : null}
                </div>
              ) : step.name === "recovery" ? (
                <>
                  <ul className="grid select-text gap-2 rounded-md border bg-muted p-4 font-mono text-sm min-[360px]:grid-cols-2">
                    {step.codes.map((code) => <li key={code}>{code}</li>)}
                  </ul>
                  {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
                  <DialogFooter>
                    {onEnrollmentComplete
                      ? <Button type="button" disabled={pending} onClick={() => void finishEnrollment(step.result)}>{pending ? "Continuing…" : "Done"}</Button>
                      : <DialogClose asChild><Button type="button">Done</Button></DialogClose>}
                  </DialogFooter>
                </>
              ) : (
                <form key={step.name} className="grid gap-4" onSubmit={handleSubmit}>
                  {step.name === "verify" ? (
                    <>
                      {step.qrCode ? (
                        <Image className="mx-auto rounded-md" src={step.qrCode} alt="Authenticator setup QR code" width={192} height={192} unoptimized />
                      ) : null}
                      <div className="grid gap-2">
                        <Label htmlFor="totp-setup-key">Setup key</Label>
                        <Input id="totp-setup-key" className="font-mono" value={step.setupKey} readOnly />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="totp-setup-code">Authenticator code</Label>
                        <Input id="totp-setup-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus disabled={pending} />
                      </div>
                    </>
                  ) : hasPassword ? (
                    <div className="grid gap-2">
                      <Label htmlFor="two-factor-password">Password</Label>
                      <Input id="two-factor-password" type="password" name="password" autoComplete="current-password" required autoFocus disabled={pending} />
                    </div>
                  ) : null}
                  {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
                  <DialogFooter>
                    <DialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancel</Button></DialogClose>
                    <Button type="submit" className="h-auto min-h-9 whitespace-normal py-2" variant={step.name === "disable" ? "destructive" : "default"} disabled={pending}>
                      {pending ? "Working…" : copy[step.name].action}
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
