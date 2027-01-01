import "server-only";

import { Resend } from "resend";

import { renderAccountEmail, type AccountEmail } from "@/lib/email-template";

const apiKey = process.env.RESEND_API_KEY?.trim();
const from = process.env.RESEND_FROM_EMAIL?.trim();
const resend = apiKey && from ? new Resend(apiKey) : null;
const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").origin;

export async function sendAccountEmail(to: string, message: AccountEmail) {
  const { subject } = message;
  const { html, text } = renderAccountEmail(message, origin);
  if (!resend || !from) {
    if (process.env.NODE_ENV === "development" && !apiKey) {
      console.info(`[Y4 Accounts] ${subject} → ${to}\n${text}`);
      return;
    }
    throw new Error("Set RESEND_API_KEY and RESEND_FROM_EMAIL to send Y4 Accounts email.");
  }

  const { error } = await resend.emails.send({ from, to, subject, text, html }, {
    signal: AbortSignal.timeout(10_000),
  });
  if (error) throw new Error(`Resend rejected "${subject}" (${error.name}, ${error.statusCode ?? "no status"}).`);
}

export function sendVerificationEmail(to: string, url: string) {
  return sendAccountEmail(to, {
    subject: "Verify your Y4 Accounts email",
    title: "Verify your email",
    paragraphs: ["Confirm that this email address belongs to you."],
    action: { label: "Verify email address", url },
    note: "You can ignore this message if you didn’t request it.",
  });
}
