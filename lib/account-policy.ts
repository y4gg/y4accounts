export const twoFactorRequiredPath = "/two-factor-required";

export const accountRoleLabels = { user: "User", developer: "Developer", admin: "Admin" } as const;
export type AccountRole = keyof typeof accountRoleLabels;

export function isAccountRole(role: unknown): role is AccountRole {
  return typeof role === "string" && Object.hasOwn(accountRoleLabels, role);
}

export function hasAdminRole(role: unknown) {
  return typeof role === "string" && role.split(",").includes("admin");
}

export function hasDeveloperRole(role: unknown) {
  return typeof role === "string" && role.split(",").includes("developer");
}

export function getAccountRole(role: unknown): AccountRole {
  if (hasAdminRole(role)) return "admin";
  return hasDeveloperRole(role) ? "developer" : "user";
}

export function isAccountBanned(user: Record<string, unknown>, now = Date.now()) {
  const expires = user.banExpires;
  return user.banned === true && (!(expires instanceof Date) || expires.getTime() > now);
}

export function needsTwoFactor({ user, session }: {
  user: Record<string, unknown>;
  session: Record<string, unknown>;
}) {
  const enrolled = user.twoFactorEnabled === true;
  const required = user.twoFactorRequired === true || (session.emailSignIn === true && enrolled);
  return required && (!enrolled || session.twoFactorVerified !== true);
}
