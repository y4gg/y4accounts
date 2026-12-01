import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { needsTwoFactor } from "./account-policy";

describe("two-factor account policy", () => {
  test("requires an enrolled authenticator after email sign-in", () => {
    const user = { twoFactorEnabled: true };
    assert.equal(needsTwoFactor({ user, session: { emailSignIn: true } }), true);
    assert.equal(needsTwoFactor({ user, session: { emailSignIn: true, twoFactorVerified: true } }), false);
  });

  test("keeps the existing policy for sessions without email sign-in", () => {
    assert.equal(needsTwoFactor({ user: { twoFactorEnabled: true }, session: {} }), false);
    assert.equal(needsTwoFactor({ user: {}, session: { emailSignIn: true } }), false);
  });

  test("enforces administrator requirements regardless of sign-in method", () => {
    const user = { twoFactorRequired: true };
    assert.equal(needsTwoFactor({ user, session: { twoFactorVerified: true } }), true);
    assert.equal(needsTwoFactor({ user: { ...user, twoFactorEnabled: true }, session: {} }), true);
    assert.equal(needsTwoFactor({ user: { ...user, twoFactorEnabled: true }, session: { twoFactorVerified: true } }), false);
  });
});
