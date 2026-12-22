
import "server-only";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

export const TRACKING_VALIDITY_DAYS = 90;

function getSigningSecret() {
  const secret =
    process.env.APPROVAL_SIGNING_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error(
      "Tracking signing secret is invalid."
    );
  }

  return Buffer.from(secret, "hex");
}

export function createTrackingToken(
  approvalId: string
) {
  return createHmac(
    "sha256",
    getSigningSecret()
  )
    .update(
      `siddhi-sales:tracking:v1:${approvalId}`
    )
    .digest("hex");
}

export function verifyTrackingToken(
  approvalId: string,
  token: string
) {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return false;
  }

  const expectedToken =
    createTrackingToken(approvalId);

  return timingSafeEqual(
    Buffer.from(token, "hex"),
    Buffer.from(expectedToken, "hex")
  );
}

export function createTrackingUrl(
  approvalId: string
) {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error(
      "Application URL is not configured."
    );
  }

  const url = new URL(
    "/tracking",
    appUrl
  );

  url.searchParams.set("id", approvalId);

  url.searchParams.set(
    "token",
    createTrackingToken(approvalId)
  );

  return url.toString();
}
