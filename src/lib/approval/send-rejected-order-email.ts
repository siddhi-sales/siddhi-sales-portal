
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { getApprovalConfig } from "@/lib/approval/config";

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function createRejectedOrderEmail(
  orderNumber: string,
  totalAmount: number
) {
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(totalAmount);

  return `
    <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#0f172a;">

      <div style="background:#020617;color:white;padding:25px;text-align:center;">
        <h1>Siddhi Sales</h1>
        <p>Procurement Portal</p>
      </div>

      <div style="padding:25px;">

        <h2 style="color:#b91c1c;">
          Order Rejected
        </h2>

        <p>
          The following order has been rejected
          through the state manager approval process.
        </p>

        <table style="width:100%;border-collapse:collapse;">

          <tr>
            <td style="padding:12px;background:#f1f5f9;">
              <strong>Order Number</strong>
            </td>
            <td style="padding:12px;">
              ${escapeHtml(orderNumber)}
            </td>
          </tr>

          <tr>
            <td style="padding:12px;background:#f1f5f9;">
              <strong>Order Amount</strong>
            </td>
            <td style="padding:12px;">
              ${escapeHtml(amount)}
            </td>
          </tr>

          <tr>
            <td style="padding:12px;background:#f1f5f9;">
              <strong>Status</strong>
            </td>
            <td style="padding:12px;color:#b91c1c;font-weight:bold;">
              Rejected
            </td>
          </tr>

        </table>

        <div style="margin-top:25px;padding:15px;background:#fef2f2;border:1px solid #fecaca;">
          This order will not be processed or dispatched.
          Rejected orders are excluded from branch budget utilisation.
        </div>

        <p style="margin-top:25px;">
          Regards,<br/>
          <strong>Siddhi Sales</strong>
        </p>

      </div>

    </div>
  `;
}

export async function sendRejectedOrderEmails(
  orderId: string
) {
  getApprovalConfig();

  const admin = createAdminClient();

  const { data: order, error: orderError } =
    await admin
      .from("orders")
      .select(
        "order_number,total_amount,order_status"
      )
      .eq("id", orderId)
      .single();

  if (
    orderError ||
    !order ||
    order.order_status !== "rejected"
  ) {
    throw new Error("Rejected order not found.");
  }

  const html = createRejectedOrderEmail(
    order.order_number,
    Number(order.total_amount)
  );

  const { data: queue, error: claimError } =
    await admin.rpc(
      "claim_rejected_order_emails",
      {
        p_order_id: orderId,
      }
    );

  if (claimError) {
    throw new Error(
      "Unable to claim rejection emails."
    );
  }

  if (!queue || queue.length === 0) {
    return {
      status: "not_claimed",
      sent: 0,
      failed: 0,
      uncertain: 0,
    };
  }

  let sent = 0;
  let failed = 0;
  let uncertain = 0;

  for (const email of queue) {
    let providerEmailId: string | null = null;

    try {
      const result = await sendEmail({
        to: email.recipient_email,
        subject: email.subject,
        html,
        idempotencyKey:
          `rejected-order-${email.id}`,
      });

      providerEmailId = result.emailId;

    } catch {
      console.error(
        "Rejection email delivery failed."
      );
    }

    const success = providerEmailId !== null;

    try {
      const { data: completed, error } =
        await admin.rpc(
          "complete_rejected_order_email",
          {
            p_email_id: email.id,
            p_attempt_count:
              email.attempt_count,
            p_success: success,
            p_provider_email_id:
              providerEmailId,
            p_error: success
              ? null
              : "Email delivery failed.",
          }
        );

      if (error || completed !== true) {
        uncertain++;
      } else if (success) {
        sent++;
      } else {
        failed++;
      }

    } catch {
      uncertain++;
    }
  }

  return {
    status:
      uncertain > 0
        ? "delivery_record_uncertain"
        : failed > 0
          ? "failed"
          : "sent",
    sent,
    failed,
    uncertain,
  };
}
