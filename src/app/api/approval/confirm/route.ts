
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getApprovalConfig } from "@/lib/approval/config";

import {
  hashApprovalToken,
  isValidApprovalToken,
} from "@/lib/approval/token";

import {
  sendApprovedOrderEmail,
} from "@/lib/approval/approved-email-template";

import {
  sendRejectedOrderEmails,
} from "@/lib/approval/send-rejected-order-email";

export const runtime = "nodejs";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function respond(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function POST(request: Request) {
  try {
    const config = getApprovalConfig();

    const origin = request.headers.get("origin");

    if (origin !== config.appUrl) {
      return respond(
        {
          success: false,
          message: "Invalid request origin.",
        },
        403
      );
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return respond(
        {
          success: false,
          message: "Invalid request.",
        },
        400
      );
    }

    const { id, token, decision } = body;

    if (
      typeof id !== "string" ||
      !UUID_REGEX.test(id) ||
      typeof token !== "string" ||
      !isValidApprovalToken(token) ||
      (decision !== "approve" &&
        decision !== "reject")
    ) {
      return respond(
        {
          success: false,
          message: "Invalid approval request.",
        },
        400
      );
    }

    const admin = createAdminClient();

    const { data, error } = await admin.rpc(
      "confirm_order_approval",
      {
        p_approval_id: id,
        p_token_hash: hashApprovalToken(token),
        p_decision: decision,
        p_notification_email: config.ownerEmail,
      }
    );

    if (error || !data?.success || !data?.order_id) {
      console.error(
        "Approval confirmation failed:",
        error?.code
      );

      return respond(
        {
          success: false,
          message:
            "Unable to confirm this approval request. The link may be invalid, expired, or already processed.",
        },
        400
      );
    }

    let notificationStatus = "pending";

    try {
      if (decision === "approve") {
        const result =
          await sendApprovedOrderEmail(data.order_id);

        notificationStatus = result.status;
      } else {
        const result =
          await sendRejectedOrderEmails(data.order_id);

        notificationStatus = result.status;
      }
    } catch {
      console.error(
        "Order decision saved, but email notification failed."
      );

      notificationStatus = "failed";
    }

    const decisionMessage =
      decision === "approve"
        ? "Order approved successfully."
        : "Order rejected successfully.";

    const emailMessage =
      notificationStatus === "sent"
        ? " Email notification accepted for delivery."
        : " Email notification delivery is not confirmed.";

    return respond({
      success: true,
      order_number: data.order_number,
      order_status: data.order_status,
      notification_status: notificationStatus,
      message: decisionMessage + emailMessage,
    });

  } catch {
    console.error("Approval API request failed.");

    return respond(
      {
        success: false,
        message: "Unable to process the approval request.",
      },
      500
    );
  }
}
