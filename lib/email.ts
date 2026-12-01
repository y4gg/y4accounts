import "server-only";

import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY?.trim();
const from = process.env.RESEND_FROM_EMAIL?.trim();
const resend = apiKey && from ? new Resend(apiKey) : null;

type EmailMessage = {
  subject: string;
  paragraphs: string[];
  action?: { label: string; url: string };
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export async function sendAccountEmail(to: string, { subject, paragraphs, action }: EmailMessage) {
  const text = [...paragraphs, ...(action ? [`${action.label}: ${action.url}`] : [])].join("\n\n");
  if (!resend || !from) {
    if (process.env.NODE_ENV === "development" && !apiKey) {
      console.info(`[Y4 Accounts] ${subject} → ${to}\n${text}`);
      return;
    }
    throw new Error("Set RESEND_API_KEY and RESEND_FROM_EMAIL to send Y4 Accounts email.");
  }

  const html = paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("");
  const button = action ? `<p><a href="${escapeHtml(action.url)}">${escapeHtml(action.label)}</a></p>` : "";
  const { error } = await resend.emails.send({ from, to, subject, text, html: html + button }, {
    signal: AbortSignal.timeout(10_000),
  });
  if (error) throw new Error(`Resend rejected "${subject}" (${error.name}, ${error.statusCode ?? "no status"}).`);
}

export function sendVerificationEmail(to: string, url: string) {
  return sendAccountEmail(to, {
    subject: "Verify your Y4 Accounts email",
    paragraphs: ["Confirm that this email address belongs to you. You can ignore this message if you didn’t request it."],
    action: { label: "Verify email address", url },
  });
}
