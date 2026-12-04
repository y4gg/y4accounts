import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameHelp, usernamePattern } from "@/lib/usernames";

export function UsernameField({ id, defaultValue, disabled, autoComplete = "username" }: {
  id: string;
  defaultValue?: string;
  disabled?: boolean;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Username (optional)</Label>
      <Input
        id={id}
        name="username"
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={defaultValue}
        maxLength={30}
        pattern={usernamePattern}
        aria-describedby={`${id}-help`}
        disabled={disabled}
      />
      <p id={`${id}-help`} className="text-sm text-muted-foreground">{usernameHelp}</p>
    </div>
  );
}
