export const usernamePattern = "[a-zA-Z0-9_.]{3,30}";
export const usernameHelp = "Use 3–30 letters, numbers, underscores, or periods.";
export const usernameTaken = "That username is already taken.";
export const usernameLockedMessage = "An administrator has locked your username.";

const usernameRegex = new RegExp(`^${usernamePattern}$`);

export function isValidUsername(value: string) {
  return usernameRegex.test(value);
}

export function parseUsername(input: FormDataEntryValue | null) {
  if (input === null) return { username: undefined };
  if (typeof input !== "string") return { error: usernameHelp };

  const username = input.trim();
  if (!isValidUsername(username)) return { error: usernameHelp };
  return { username: username.toLowerCase() };
}
