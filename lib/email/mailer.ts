export type SendEmailResult = {
  sent: boolean;
  provider: "resend" | "none";
};

/**
 * Sends a transactional email using Resend if `RESEND_API_KEY` is configured.
 * Does not invent credentials or pretend an email was sent when unconfigured.
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
  firstName?: string | null;
}): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "Merkato <no-reply@merkato.local>";

  if (!resendKey) {
    return { sent: false, provider: "none" };
  }

  const greeting = params.firstName ? `Hi ${params.firstName},` : "Hello,";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [params.to],
      subject: "Reset your Merkato password",
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
          <h2>Reset your Merkato password</h2>
          <p>${greeting}</p>
          <p>We received a request to reset the password for your Merkato account. This link expires in 30 minutes and can only be used once.</p>
          <p style="margin: 24px 0;">
            <a href="${params.resetUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Reset Password
            </a>
          </p>
          <p style="font-size: 12px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Email send failed");
    throw new Error(`Email provider error: ${errText}`);
  }

  return { sent: true, provider: "resend" };
}
