import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameHelp, usernamePattern } from "@/lib/usernames";

export const usernameInputProps = {
  autoCapitalize: "none",
  spellCheck: false,
  maxLength: 30,
  pattern: usernamePattern,
};

export function UsernameField({ id, defaultValue, autoComplete = "username" }: {
  id: string;
  defaultValue?: string;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Username</Label>
      <Input
        {...usernameInputProps}
        id={id}
        name="username"
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        aria-describedby={`${id}-help`}
        required
      />
      <p id={`${id}-help`} className="text-sm text-muted-foreground">{usernameHelp}</p>
    </div>
  );
}
