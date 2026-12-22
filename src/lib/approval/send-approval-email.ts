
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { getApprovalConfig } from "./config";
import { createApprovalEmail } from "./email-template";
import { createTrackingUrl } from "./tracking-token";

import {
  createApprovalToken,
  verifyApprovalToken,
} from "./token";

export async function sendApprovalEmail(
  orderId: string
) {
  const config = getApprovalConfig();
  const admin = createAdminClient();

  const appUrl = config.appUrl;

  const { data: queue, error: queueError } =
    await admin.rpc("claim_approval_email", {
      p_order_id: orderId,
    });

  if (queueError) {
    throw new Error(
      "Unable to claim approval email."
    );
  }

  const email = queue?.[0];

  if (!email) {
    return {
      success: false,
      status: "not_claimed",
    };
  }

  let providerEmailId: string | null = null;

  try {
    const {
      data: approval,
      error: approvalError,
    } = await admin
      .from("order_approvals")
      .select("*")
      .eq("order_id", orderId)
      .single();

    if (
      approvalError ||
      !approval ||
      approval.approval_status !== "pending" ||
      new Date(approval.expires_at).getTime() <= Date.now()
    ) {
      throw new Error(
        "Approval request is unavailable."
      );
    }

    if (
      !approval.tracking_expires_at ||
      !Number.isFinite(
        Date.parse(approval.tracking_expires_at)
      ) ||
      Date.parse(approval.tracking_expires_at) <= Date.now()
    ) {
      throw new Error(
        "Order tracking is unavailable."
      );
    }

    const {
      data: order,
      error: orderError,
    } = await admin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (
      orderError ||
      !order ||
      order.order_status !== "pending_approval"
    ) {
      throw new Error(
        "Pending order not found."
      );
    }

    const {
      data: items,
      error: itemsError,
    } = await admin
      .from("order_items")
      .select(
        "sku, product_name, quantity, unit_price, line_total"
      )
      .eq("order_id", orderId)
      .order("id");

    if (itemsError || !items?.length) {
      throw new Error(
        "Order items not found."
      );
    }

    const {
      data: context,
      error: contextError,
    } = await admin.rpc(
      "get_approval_email_context",
      {
        p_order_id: orderId,
      }
    );

    if (contextError || !context) {
      throw new Error(
        "Order details are unavailable."
      );
    }

    const { token } =
      createApprovalToken(approval.id);

    if (
      !verifyApprovalToken(
        token,
        approval.token_hash
      )
    ) {
      throw new Error(
        "Approval token mismatch."
      );
    }

    const approveUrl = new URL(
      "/approval",
      appUrl
    );

    approveUrl.searchParams.set(
      "id",
      approval.id
    );

    approveUrl.searchParams.set(
      "token",
      token
    );

    approveUrl.searchParams.set(
      "decision",
      "approve"
    );

    const rejectUrl = new URL(approveUrl);

    rejectUrl.searchParams.set(
      "decision",
      "reject"
    );

    const trackingUrl =
      createTrackingUrl(approval.id);

    const html = createApprovalEmail({
      orderNumber: order.order_number,

      branchName: context.branch_name,

      branchCode: context.branch_code,

      stateName: context.state_name,

      managerName: approval.manager_name,

      requestedBy: context.requested_by,

      submittedAt: order.submitted_at,

      items: items.map((item) => ({
        sku: item.sku,
        productName: item.product_name,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unit_price),
        lineTotal: Number(item.line_total),
      })),

      subtotal:
        order.subtotal == null
          ? null
          : Number(order.subtotal),

      totalGST:
        order.total_gst == null
          ? null
          : Number(order.total_gst),

      totalAmount:
        Number(order.total_amount),

      remarks:
        order.remarks || undefined,

      approveUrl:
        approveUrl.toString(),

      rejectUrl:
        rejectUrl.toString(),

      trackingUrl,
    });

    const result = await sendEmail({
      to: email.recipient_email,

      subject: email.subject,

      html,

      idempotencyKey:
        `approval-email-${email.id}`,
    });

    providerEmailId = result.emailId;

  } catch {
    const { data: recorded, error: recordError } =
      await admin.rpc(
        "complete_approval_email",
        {
          p_email_id: email.id,
          p_attempt_count: email.attempt_count,
          p_success: false,
          p_provider_email_id: null,
          p_error: "Approval email processing failed.",
        }
      );

    return {
      success: false,
      status:
        recordError || recorded !== true
          ? "delivery_record_uncertain"
          : "failed",
    };
  }

  const {
    data: completed,
    error: completeError,
  } = await admin.rpc(
    "complete_approval_email",
    {
      p_email_id: email.id,

      p_attempt_count: email.attempt_count,

      p_success: true,

      p_provider_email_id: providerEmailId,

      p_error: null,
    }
  );

  if (
    completeError ||
    completed !== true
  ) {
    return {
      success: false,
      status: "delivery_record_uncertain",
    };
  }

  return {
    success: true,
    status: "sent",
  };
}
