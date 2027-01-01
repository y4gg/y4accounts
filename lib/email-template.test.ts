import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { renderAccountEmail } from "./email-template";

const origin = "https://account.example.com";

describe("account email template", () => {
  test("escapes message content in HTML", () => {
    const { html, text } = renderAccountEmail({
      subject: "Banned",
      title: "Your account was banned",
      paragraphs: ["Reason: <img src=x onerror=alert(1)>\nSecond line"],
      action: { label: "Sign in", url: `${origin}/login?a=1&b="2"` },
    }, origin);
    assert.ok(!html.includes("<img"));
    assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;<br>Second line"));
    assert.ok(html.includes(`href="${origin}/login?a=1&amp;b=&quot;2&quot;"`));
    assert.ok(text.includes("Reason: <img src=x onerror=alert(1)>\nSecond line"));
  });

  test("includes the code, link, and note in both formats", () => {
    const { html, text } = renderAccountEmail({
      subject: "Code",
      title: "Your sign-in code",
      paragraphs: ["Enter this code."],
      code: "042917",
      action: { label: "Open", url: `${origin}/open` },
      note: "Ignore this message.",
    }, origin);
    for (const content of ["042917", `${origin}/open`, "Ignore this message."]) {
      assert.ok(html.includes(content));
      assert.ok(text.includes(content));
    }
  });
});
