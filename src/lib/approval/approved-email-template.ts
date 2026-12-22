
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { getApprovalConfig } from "./config";

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function currency(value: number | null) {
  if (value == null) return "Not available";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export async function sendApprovedOrderEmail(
  orderId: string
) {
  const config = getApprovalConfig();
  const admin = createAdminClient();

  const { data: queue, error: queueError } =
    await admin.rpc(
      "claim_approved_order_email",
      {
        p_order_id: orderId,
      }
    );

  if (queueError) {
    throw new Error(
      "Unable to claim notification."
    );
  }

  const email = queue?.[0];

  if (!email) {
    return {
      success: false,
      status: "not_claimed",
    };
  }

  let providerEmailId: string;

  try {
    const {
      data: approval,
      error: approvalError,
    } = await admin
      .from("order_approvals")
      .select("id, approval_status")
      .eq("order_id", orderId)
      .single();

    if (
      approvalError ||
      !approval ||
      approval.approval_status !== "approved"
    ) {
      throw new Error(
        "Approved order not found."
      );
    }

    const { data: order, error: orderError } =
      await admin.rpc(
        "get_order_tracking_details",
        {
          p_approval_id: approval.id,
        }
      );

    if (
      orderError ||
      !order ||
      order.approval_status !== "approved" ||
      ![
        "approved",
        "processing",
        "dispatched",
        "delivered",
      ].includes(order.order_status)
    ) {
      throw new Error(
        "Order details unavailable."
      );
    }

    const rows = (order.items || [])
      .map(
        (item: {
          sku: string;
          product_name: string;
          quantity: number;
          unit_price: number;
          line_total: number;
        }) => `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #ddd;">
              ${escapeHtml(item.sku)}
            </td>
            <td style="padding:10px;border-bottom:1px solid #ddd;">
              ${escapeHtml(item.product_name)}
            </td>
            <td style="padding:10px;text-align:center;">
              ${Number(item.quantity)}
            </td>
            <td style="padding:10px;text-align:right;">
              ${currency(item.unit_price)}
            </td>
            <td style="padding:10px;text-align:right;">
              ${currency(item.line_total)}
            </td>
          </tr>
        `
      )
      .join("");

    const dashboardUrl = new URL(
      "/dashboard/orders",
      config.appUrl
    ).toString();

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:760px;margin:auto;color:#0f172a;">

        <div style="background:#020617;color:white;padding:25px;text-align:center;">
          <h1>Siddhi Sales</h1>
          <p>Procurement Portal</p>
        </div>

        <div style="padding:25px;">

          <h2 style="color:#15803d;">
            New Approved Order
          </h2>

          <p>
            An order has been approved and is
            ready for processing.
          </p>

          <p>
            <strong>Order Number:</strong>
            ${escapeHtml(order.order_number)}
          </p>

          <p>
            <strong>State:</strong>
            ${escapeHtml(order.state_name)}
          </p>

          <p>
            <strong>Branch:</strong>
            ${escapeHtml(order.branch_name)}
          </p>

          <p>
            <strong>Branch Code:</strong>
            ${escapeHtml(order.branch_code)}
          </p>

          <p>
            <strong>Requested By:</strong>
            ${escapeHtml(order.requested_by)}
          </p>

          <p>
            <strong>Assigned Approver:</strong>
            ${escapeHtml(order.manager_name)}
          </p>

          <p>
            <strong>Approved On:</strong>
            ${escapeHtml(formatDate(order.decided_at))}
          </p>

          <h3>Ordered Products</h3>

          <table style="width:100%;border-collapse:collapse;font-size:13px;">

            <thead style="background:#e2e8f0;">
              <tr>
                <th style="padding:10px;">SKU</th>
                <th style="padding:10px;">Product</th>
                <th style="padding:10px;">Qty</th>
                <th style="padding:10px;">Rate</th>
                <th style="padding:10px;">Amount</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>

          </table>

          <div style="text-align:right;margin-top:20px;">

            <p>
              Subtotal:
              ${currency(order.subtotal)}
            </p>

            <p>
              GST:
              ${currency(order.total_gst)}
            </p>

            <h2>
              Grand Total:
              ${currency(order.total_amount)}
            </h2>

          </div>

          ${
            order.remarks
              ? `<p><strong>Remarks:</strong>
                 ${escapeHtml(order.remarks)}</p>`
              : ""
          }

          <div style="text-align:center;margin-top:25px;">

            <a href="${escapeHtml(dashboardUrl)}"
               style="display:inline-block;background:#1d4ed8;color:white;padding:15px 25px;text-decoration:none;border-radius:8px;">
              Open Owner Orders
            </a>

          </div>

        </div>

      </div>
    `;

    const result = await sendEmail({
      to: email.recipient_email,
      subject: email.subject,
      html,
      idempotencyKey:
        `approved-order-${email.id}`,
    });

    providerEmailId = result.emailId;

  } catch {
    const { data, error } = await admin.rpc(
      "complete_approved_order_email",
      {
        p_email_id: email.id,
        p_attempt_count: email.attempt_count,
        p_success: false,
        p_provider_email_id: null,
        p_error: "Notification processing failed.",
      }
    );

    return {
      success: false,
      status:
        error || data !== true
          ? "delivery_record_uncertain"
          : "failed",
    };
  }

  const { data, error } = await admin.rpc(
    "complete_approved_order_email",
    {
      p_email_id: email.id,
      p_attempt_count: email.attempt_count,
      p_success: true,
      p_provider_email_id: providerEmailId,
      p_error: null,
    }
  );

  if (error || data !== true) {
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
