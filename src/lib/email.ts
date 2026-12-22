
import "server-only";

import { Resend } from "resend";

type EmailOptions = {
  to: string;
  subject: string;
  html: string;
  idempotencyKey?: string;
};

export async function sendEmail({
  to,
  subject,
  html,
  idempotencyKey,
}: EmailOptions) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  const demoMode =
    process.env.ORDER_APPROVAL_DEMO_MODE;

  const testRecipient =
    process.env.EMAIL_TEST_RECIPIENT?.trim();

  if (!apiKey || !from) {
    throw new Error(
      "Email service is not configured."
    );
  }

  if (
    demoMode !== "true" &&
    demoMode !== "false"
  ) {
    throw new Error(
      "Email delivery mode is not configured."
    );
  }

  if (demoMode === "true" && !testRecipient) {
    throw new Error(
      "Demo email recipient is not configured."
    );
  }

  const recipient =
    demoMode === "true" ? testRecipient! : to.trim();

  if (!recipient) {
    throw new Error(
      "Email recipient is missing."
    );
  }

  const resend = new Resend(apiKey);

  const { data, error } =
    await resend.emails.send(
      {
        from,
        to: recipient,
        subject:
          demoMode === "true"
            ? `[DEMO] ${subject}`
            : subject,
        html,
      },
      idempotencyKey
        ? { idempotencyKey }
        : undefined
    );

  if (error || !data?.id) {
    console.error(
      "Email delivery request failed:",
      error
    );

    throw new Error(
      "Unable to send email. Check Resend configuration."
    );
  }

  return {
    success: true,
    emailId: data.id,
  };
}
