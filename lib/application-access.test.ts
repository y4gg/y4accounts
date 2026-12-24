import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { allowsApplicationAccess, parseAccessList } from "./application-access";

const account = { id: "alice-id", username: "alice", email: "Alice@example.org", emailVerified: true };
const byEmail = { emails: ["alice@example.org"], accounts: [] };
const byUsername = { emails: [], accounts: [{ id: "alice-id", username: "alice" }] };

describe("application access", () => {
  test("normalizes exact addresses and usernames and removes duplicates", () => {
    assert.deepEqual(parseAccessList("  Alice@example.org\r\n@Alice,alice\nALICE@example.org\n bob.2 "), {
      ok: true, emails: ["alice@example.org"], usernames: ["alice", "bob.2"],
    });
  });

  test("rejects empty, malformed and oversized lists as a whole", () => {
    for (const input of ["", " ,\n ", "alice\n@ab", "bad name", "bob@example", "alice\n*"]) {
      assert.equal(parseAccessList(input).ok, false);
    }
    const names = Array.from({ length: 500 }, (_, i) => `user${i}`).join("\n");
    assert.equal(parseAccessList(names).ok, true);
    assert.equal(parseAccessList(names + "\nbob@example.org").ok, false);
  });

  test("only a missing policy is open by default", () => {
    assert.equal(allowsApplicationAccess(null, account), true);
    assert.equal(allowsApplicationAccess({ emails: [], accounts: [] }, account), false);
  });

  test("requires an exact, verified address for email grants", () => {
    assert.equal(allowsApplicationAccess(byEmail, account), true);
    assert.equal(allowsApplicationAccess(byEmail, { ...account, emailVerified: false }), false);
    assert.equal(allowsApplicationAccess(byEmail, { ...account, email: "alice+work@example.org" }), false);
    assert.equal(allowsApplicationAccess(byEmail, { ...account, email: "bob@example.org" }), false);
  });

  test("a username grant requires the original account and its listed name", () => {
    assert.equal(allowsApplicationAccess(byUsername, { ...account, emailVerified: false }), true);
    assert.equal(allowsApplicationAccess(byUsername, { ...account, username: "renamed" }), false);
    assert.equal(allowsApplicationAccess(byUsername, { ...account, id: "another-id" }), false);
  });

  test("either match works, and grants are specific to one app", () => {
    const mixed = { ...byUsername, emails: ["team@example.org"] };
    assert.equal(allowsApplicationAccess(mixed, account), true);
    const teammate = { ...account, id: "bob-id", username: "bob", email: "team@example.org" };
    assert.equal(allowsApplicationAccess(mixed, teammate), true);
    assert.equal(allowsApplicationAccess(byUsername, teammate), false);
  });
});
