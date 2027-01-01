import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameHelp, usernamePattern } from "@/lib/usernames";

type UsernameInputProps = {
  id: string;
  defaultValue?: string;
  disabled?: boolean;
  autoComplete?: string;
};

/** The input alone. Its description needs the id `${id}-help`. */
export function UsernameInput({ id, defaultValue, disabled, autoComplete = "username" }: UsernameInputProps) {
  return (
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
      required
    />
  );
}

export function UsernameField(props: UsernameInputProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={props.id}>Username</Label>
      <UsernameInput {...props} />
      <p id={`${props.id}-help`} className="text-sm text-muted-foreground">{usernameHelp}</p>
    </div>
  );
}
