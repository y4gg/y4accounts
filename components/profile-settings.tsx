"use client";

import { useRef, useState, useTransition } from "react";
import { Check, LoaderCircle, Save } from "lucide-react";

import { updateProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { FieldRow, Section, SectionHeader, SettingRow } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameInputProps } from "@/components/username-field";
import { authClient } from "@/lib/auth-client";
import { usernameHelp, usernameLockedMessage } from "@/lib/usernames";
import { cn } from "@/lib/utils";

export function ProfileSettings({ initialName, initialUsername, initialEmail, emailVerified, profileLocked, usernameLocked }: {
  initialName: string;
  initialUsername: string;
  initialEmail: string;
  emailVerified: boolean;
  profileLocked: boolean;
  usernameLocked: boolean;
}) {
  return (
    <Section>
      <SectionHeader title="Profile" description={profileLocked ? "An administrator has locked profile editing for your account." : undefined} />
      <div className="segments">
        {!emailVerified ? <VerifyEmailRow email={initialEmail} /> : null}
        <ProfileField
          name="name"
          label="Full name"
          initialValue={initialName}
          disabled={profileLocked}
          inputProps={{ autoComplete: "name", maxLength: 200 }}
        />
        <ProfileField
          name="username"
          label="Username"
          hint={usernameLocked ? usernameLockedMessage : usernameHelp}
          initialValue={initialUsername}
          disabled={profileLocked || usernameLocked}
          inputProps={{ ...usernameInputProps, autoComplete: "username" }}
        />
      </div>
    </Section>
  );
}

function VerifyEmailRow({ email }: { email: string }) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function verifyEmail() {
    setFeedback(null);
    startTransition(async () => {
      try {
        const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/account" });
        setFeedback(error
          ? { ok: false, message: error.message || "Could not send a verification email. Try again." }
          : { ok: true, message: `A verification link is on its way to ${email}. Check your inbox and spam folder.` });
      } catch {
        setFeedback({ ok: false, message: "Could not send a verification email. Try again." });
      }
    });
  }

  return (
    <SettingRow
      title="Verify your email"
      detail={(
        <span role="status" className={cn(feedback && !feedback.ok && "text-destructive")}>
          {feedback?.message ?? `We’ll send a link to ${email}.`}
        </span>
      )}
      className="@xl/page:flex-nowrap"
    >
      <Button type="button" variant="secondary" disabled={isPending} onClick={verifyEmail}>
        {isPending ? "Sending…" : "Send verification email"}
      </Button>
    </SettingRow>
  );
}

/** A field that saves by itself. Its save button appears inside the input once the value changes. */
function ProfileField({ name, label, hint, initialValue, disabled, inputProps }: {
  name: "name" | "username";
  label: string;
  hint?: string;
  initialValue: string;
  disabled: boolean;
  inputProps: React.ComponentProps<"input">;
}) {
  const id = `profile-${name}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();
  const [savedValue, setSavedValue] = useState(initialValue);
  const [value, setValue] = useState(initialValue);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState("");
  const changed = value !== savedValue;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || !changed) return;
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const result = await updateProfileAction(formData);
        if (!result.ok) {
          setError(result.error ?? "Changes could not be saved.");
          return;
        }
        const saved = result[name] ?? value;
        setSavedValue(saved);
        setValue(saved);
        setJustSaved(true);
        // The button is about to hide, so keyboard focus needs somewhere to go.
        if (buttonRef.current?.matches(":focus-visible")) inputRef.current?.focus();
      } catch {
        setError("Could not save your changes. Try again.");
      }
    });
  }

  return (
    <FieldRow
      title={<Label htmlFor={id} className="text-base">{label}</Label>}
      detail={error || hint ? (
        <p id={`${id}-help`}>{error ? <span role="alert" className="text-destructive">{error}</span> : hint}</p>
      ) : undefined}
    >
      <form className="relative" onSubmit={handleSubmit}>
        <Input
          {...inputProps}
          ref={inputRef}
          id={id}
          name={name}
          className={disabled ? undefined : "pr-14"}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setJustSaved(false);
            setError("");
          }}
          readOnly={isPending}
          disabled={disabled}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-help` : undefined}
        />
        {!disabled ? (
          <>
            <Button
              ref={buttonRef}
              type="submit"
              size="icon-lg"
              aria-label={`Save ${label.toLowerCase()}`}
              className={cn(
                "absolute inset-y-0 right-1.5 my-auto transition-[opacity,scale,visibility,background-color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                !changed && !isPending && "invisible scale-50 opacity-0",
                // Leaves the check mark up for a moment before the button hides.
                justSaved && !isPending && "delay-1200",
              )}
            >
              {isPending ? <LoaderCircle className="motion-safe:animate-spin" />
                : justSaved ? <Check className="animate-in duration-300 fade-in-0 zoom-in-50" />
                  : <Save />}
            </Button>
            <span role="status" className="sr-only">{justSaved && !isPending ? `${label} saved.` : ""}</span>
          </>
        ) : null}
      </form>
    </FieldRow>
  );
}
