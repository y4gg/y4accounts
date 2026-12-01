export const twoFactorRequiredPath = "/two-factor-required";

export function isAccountBanned(user: Record<string, unknown>, now = Date.now()) {
  const expires = user.banExpires;
  return user.banned === true && (!(expires instanceof Date) || expires.getTime() > now);
}

export function needsTwoFactor({ user, session }: {
  user: Record<string, unknown>;
  session: Record<string, unknown>;
}) {
  return user.twoFactorRequired === true && (user.twoFactorEnabled !== true || session.twoFactorVerified !== true);
}
