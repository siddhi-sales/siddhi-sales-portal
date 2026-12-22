
import "server-only";

import {
  createHmac,
  createHash,
  timingSafeEqual,
} from "node:crypto";

const APPROVAL_VALIDITY_DAYS = 7;

function getSigningSecret() {
  const secret =
    process.env.APPROVAL_SIGNING_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error(
      "Approval signing secret is missing or invalid."
    );
  }

  return Buffer.from(secret, "hex");
}

export function hashApprovalToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function createApprovalToken(
  approvalId: string
) {
  const token = createHmac(
    "sha256",
    getSigningSecret()
  )
    .update(`siddhi-sales:approval:v1:${approvalId}`)
    .digest("hex");

  return {
    token,
    tokenHash: hashApprovalToken(token),
    expiresAt: new Date(
      Date.now() +
        APPROVAL_VALIDITY_DAYS * 24 * 60 * 60 * 1000
    ).toISOString(),
  };
}

export function isValidApprovalToken(
  token: string
) {
  return /^[a-f0-9]{64}$/.test(token);
}

export function verifyApprovalToken(
  token: string,
  storedHash: string
) {
  if (
    !isValidApprovalToken(token) ||
    !/^[a-f0-9]{64}$/.test(storedHash)
  ) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(hashApprovalToken(token), "hex"),
    Buffer.from(storedHash, "hex")
  );
}
