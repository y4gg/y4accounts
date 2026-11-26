import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export async function sendVerificationEmail(email: string, verificationUrl: string) {
  if (!resend) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is required to send verification email.");
    }
    console.info(`[Y4 Accounts] Verification URL for ${email}: ${verificationUrl}`);
    return;
  }

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? "Y4 Accounts <accounts@resend.dev>",
    to: email,
    subject: "Verify your Y4 Accounts email",
    html: `<p>Verify your email to finish setting up Y4 Accounts.</p><p><a href="${escapeHtml(verificationUrl)}">Verify email</a></p>`,
  });
}
