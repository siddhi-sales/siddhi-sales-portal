
import "server-only";

export function getApprovalConfig() {
  const mode =
    process.env.ORDER_APPROVAL_DEMO_MODE;

  if (mode !== "true" && mode !== "false") {
    throw new Error(
      "Approval delivery mode is not configured."
    );
  }

  const demoMode = mode === "true";

  const testRecipient =
    process.env.EMAIL_TEST_RECIPIENT?.trim();

  const appUrl =
    process.env.APP_URL?.trim();

  const ownerEmail =
    process.env.SIDHHI_SALES_NOTIFICATION_EMAIL?.trim();

  if (!appUrl) {
    throw new Error(
      "Application URL is not configured."
    );
  }

  const parsedUrl = new URL(appUrl);

  if (
    parsedUrl.protocol !== "http:" &&
    parsedUrl.protocol !== "https:"
  ) {
    throw new Error(
      "Invalid application URL."
    );
  }

  if (
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error(
      "Application URL must not contain credentials."
    );
  }

  if (demoMode && !testRecipient) {
    throw new Error(
      "Demo email recipient is missing."
    );
  }

  if (!demoMode) {
    if (parsedUrl.protocol !== "https:") {
      throw new Error(
        "Live approval links require HTTPS."
      );
    }

    if (
      parsedUrl.hostname === "localhost" ||
      parsedUrl.hostname === "127.0.0.1" ||
      parsedUrl.hostname === "[::1]" ||
      parsedUrl.hostname.endsWith(".local")
    ) {
      throw new Error(
        "Live approval links require a public website."
      );
    }
  }

  if (!ownerEmail) {
    throw new Error(
      "Siddhi Sales notification email is missing."
    );
  }

  return {
    demoMode,
    testRecipient,
    appUrl: parsedUrl.origin,
    ownerEmail,
  };
}
