import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendVerificationEmail(email: string, verificationUrl: string) {
  if (!resend) {
    console.info(`[Y4 Accounts] Verification URL for ${email}: ${verificationUrl}`);
    return;
  }

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? "Y4 Accounts <accounts@resend.dev>",
    to: email,
    subject: "Verify your Y4 Accounts email",
    html: `<p>Verify your email to finish setting up Y4 Accounts.</p><p><a href="${verificationUrl}">Verify email</a></p>`,
  });
}
