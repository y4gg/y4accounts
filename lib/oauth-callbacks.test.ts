import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { isWildcardCallbackUrl, validateApplicationRedirectUri } from "./oauth-callbacks";

describe("wildcard OAuth callbacks", () => {
  test("matches exactly one subdomain label and keeps an exact callback path", () => {
    const registered = ["https://*.preview.example.com/auth/callback"];
    assert.equal(validateApplicationRedirectUri("https://build-42.preview.example.com/auth/callback", registered, false), true);

    for (const uri of [
      "https://preview.example.com/auth/callback",
      "https://nested.build-42.preview.example.com/auth/callback",
      "https://build-42.preview.example.com.other.test/auth/callback",
      "https://build-42.notpreview.example.com/auth/callback",
      "https://build-42.preview.example.com/auth/other",
    ]) {
      assert.equal(validateApplicationRedirectUri(uri, registered, false), false);
    }
  });

  test("matches a wildcard beside literal text in the first subdomain label", () => {
    const registered = ["https://preview-*.example.com/api/auth/callback/y4"];
    assert.equal(isWildcardCallbackUrl(registered[0]), true);
    for (const host of ["preview-42.example.com", "preview-gym-pr-42.example.com"]) {
      assert.equal(validateApplicationRedirectUri(`https://${host}/api/auth/callback/y4`, registered, false), true);
    }

    for (const uri of [
      "https://preview-.example.com/api/auth/callback/y4",
      "https://preview.example.com/api/auth/callback/y4",
      "https://preview-42-.example.com/api/auth/callback/y4",
      "https://other-preview-42.example.com/api/auth/callback/y4",
      "https://preview-42.nested.example.com/api/auth/callback/y4",
      "https://nested.preview-42.example.com/api/auth/callback/y4",
      "https://preview-42.example.com.other.test/api/auth/callback/y4",
      "https://preview-42.notexample.com/api/auth/callback/y4",
      "https://preview-42.example.com/api/auth/callback/other",
      `https://preview-${"a".repeat(56)}.example.com/api/auth/callback/y4`,
    ]) {
      assert.equal(validateApplicationRedirectUri(uri, registered, false), false, uri);
    }

    const surrounded = ["https://app-*-app.example.com/auth/callback"];
    assert.equal(validateApplicationRedirectUri("https://app-42-app.example.com/auth/callback", surrounded, false), true);
    assert.equal(validateApplicationRedirectUri("https://app-app.example.com/auth/callback", surrounded, false), false);
    assert.equal(validateApplicationRedirectUri("https://app-42.example.com/auth/callback", surrounded, false), false);
  });

  test("matches combined host and path wildcards within the registered scheme, port, and query", () => {
    const registered = ["https://*.preview.example.com:8443/auth/*?mode=sso"];
    assert.equal(validateApplicationRedirectUri("https://build.preview.example.com:8443/auth/nested/callback?mode=sso", registered, false), true);

    for (const uri of [
      "http://build.preview.example.com:8443/auth/callback?mode=sso",
      "https://build.preview.example.com/auth/callback?mode=sso",
      "https://build.preview.example.com:8443/authorize?mode=sso",
      "https://build.preview.example.com:8443/auth/callback?mode=other",
      "https://user@build.preview.example.com:8443/auth/callback?mode=sso",
      "https://build.preview.example.com:8443/auth/callback?mode=sso#fragment",
      "https://build.preview.example.com:8443/auth/../callback?mode=sso",
      "https://build.preview.example.com:8443/auth/nested%2fcallback?mode=sso",
      "https://build.preview.example.com:8443/auth/nested%5ccallback?mode=sso",
      "https://build.preview.example.com:8443/auth/nested%252fcallback?mode=sso",
    ]) {
      assert.equal(validateApplicationRedirectUri(uri, registered, false), false);
    }
  });

  test("allows path wildcards on a fixed host and port, including local HTTP", () => {
    const registered = ["http://localhost:3000/auth/*"];
    assert.equal(validateApplicationRedirectUri("http://localhost:3000/auth/callback", registered, false), true);
    assert.equal(validateApplicationRedirectUri("http://localhost:3001/auth/callback", registered, false), false);
    assert.equal(validateApplicationRedirectUri("http://127.0.0.1:3000/auth/callback", registered, false), false);
  });

  test("rejects public suffixes and wildcards outside the supported positions", () => {
    assert.equal(isWildcardCallbackUrl("https://*.project.github.io/auth/*"), true);

    for (const pattern of [
      "*",
      "https://*.com/auth/callback",
      "https://*.co.uk/auth/callback",
      "https://*.github.io/auth/callback",
      "https://build-*.com/auth/callback",
      "https://build-*.github.io/auth/callback",
      "https://build-*/auth/callback",
      "https://-*.example.com/auth/callback",
      "https://*-.example.com/auth/callback",
      "https://build-*-*.example.com/auth/callback",
      "https://build-%2a.example.com/auth/*",
      "https://app.*.example.com/auth/callback",
      "https://app.example.com:*/auth/callback",
      "https://app.example.com/auth/*/callback",
      "https://app.example.com/auth/callback?next=*",
      "https://%2a.example.com/auth/*",
      "https://app.example.com/auth/../*",
      "http://*.example.com/auth/callback",
    ]) {
      assert.equal(isWildcardCallbackUrl(pattern), false);
    }
  });

  test("retains provider-approved exact matches and rejects literal wildcard destinations", () => {
    const exact = "https://app.example.com/auth/callback";
    const pattern = "https://*.example.com/auth/callback";
    assert.equal(validateApplicationRedirectUri(exact, [exact], true), true);
    assert.equal(validateApplicationRedirectUri(exact, [exact], false), false);
    assert.equal(validateApplicationRedirectUri(pattern, [pattern], true), false);
  });
});
