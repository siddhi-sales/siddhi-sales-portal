
import "server-only";

import {
  randomInt,
  createHmac,
} from "node:crypto";

export function hashApprovalOTP(
  approvalId: string,
  otp: string
) {
  const secret =
    process.env.APPROVAL_SIGNING_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error(
      "Approval signing secret is invalid."
    );
  }

  return createHmac(
    "sha256",
    Buffer.from(secret, "hex")
  )
    .update(`siddhi-sales:otp:v1:${approvalId}:${otp}`)
    .digest("hex");
}

export function createApprovalOTP(
  approvalId: string
) {
  const otp = randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  return {
    otp,
    otpHash: hashApprovalOTP(approvalId, otp),
  };
}
