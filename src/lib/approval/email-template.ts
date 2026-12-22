
import "server-only";

type OrderItem = {
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type ApprovalEmailData = {
  orderNumber: string;
  branchName: string;
  branchCode: string;
  stateName: string;
  managerName: string;
  requestedBy: string;
  submittedAt: string;
  items: OrderItem[];
  subtotal: number | null;
  totalGST: number | null;
  totalAmount: number;
  remarks?: string;
  approveUrl: string;
  rejectUrl: string;
  trackingUrl?: string;
};

function escapeHtml(value: string) {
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
    minimumFractionDigits: 2,
  }).format(value);
}

export function createApprovalEmail(
  order: ApprovalEmailData
) {
  const submittedDate =
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(order.submittedAt));

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px;border-bottom:1px solid #e2e8f0;">
          ${escapeHtml(item.sku)}
        </td>
        <td style="padding:12px;border-bottom:1px solid #e2e8f0;">
          ${escapeHtml(item.productName)}
        </td>
        <td style="padding:12px;text-align:center;border-bottom:1px solid #e2e8f0;">
          ${item.quantity}
        </td>
        <td style="padding:12px;text-align:right;border-bottom:1px solid #e2e8f0;">
          ${currency(item.unitPrice)}
        </td>
        <td style="padding:12px;text-align:right;border-bottom:1px solid #e2e8f0;">
          ${currency(item.lineTotal)}
        </td>
      </tr>
    `
    )
    .join("");

  return `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a;">

    <div style="max-width:760px;margin:25px auto;background:#ffffff;border:1px solid #e2e8f0;">

      <div style="background:#020617;padding:30px;text-align:center;color:#ffffff;">

        <h1 style="margin:0;font-size:30px;">
          Siddhi Sales
        </h1>

        <p style="margin:10px 0 0;color:#cbd5e1;">
          Procurement Portal
        </p>

      </div>

      <div style="padding:28px;">

        <h2 style="margin-top:0;">
          Order Approval Required
        </h2>

        <p>
          Dear ${escapeHtml(order.managerName)},
        </p>

        <p style="line-height:1.6;color:#475569;">
          A new procurement order has been submitted
          and requires your approval.
          Please review the order details below.
        </p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:18px;margin:22px 0;">

          <p><strong>Order Number:</strong>
            ${escapeHtml(order.orderNumber)}
          </p>

          <p><strong>State:</strong>
            ${escapeHtml(order.stateName)}
          </p>

          <p><strong>Branch:</strong>
            ${escapeHtml(order.branchName)}
          </p>

          <p><strong>Branch Code:</strong>
            ${escapeHtml(order.branchCode)}
          </p>

          <p><strong>Requested By:</strong>
            ${escapeHtml(order.requestedBy)}
          </p>

          <p><strong>Submitted On:</strong>
            ${escapeHtml(submittedDate)}
          </p>

          <p><strong>Status:</strong>
            <span style="color:#b45309;">
              Pending Approval
            </span>
          </p>

        </div>

        <h3>Ordered Products</h3>

        <table style="width:100%;border-collapse:collapse;font-size:13px;">

          <thead style="background:#e2e8f0;">

            <tr>
              <th style="padding:12px;text-align:left;">SKU</th>
              <th style="padding:12px;text-align:left;">Product</th>
              <th style="padding:12px;">Qty</th>
              <th style="padding:12px;text-align:right;">Rate</th>
              <th style="padding:12px;text-align:right;">Amount</th>
            </tr>

          </thead>

          <tbody>
            ${itemRows}
          </tbody>

        </table>

        <div style="margin-top:22px;text-align:right;">

          <p>
            Subtotal:
            <strong>${currency(order.subtotal)}</strong>
          </p>

          <p>
            GST:
            <strong>${currency(order.totalGST)}</strong>
          </p>

          <h2 style="border-top:1px solid #cbd5e1;padding-top:15px;">
            Grand Total: ${currency(order.totalAmount)}
          </h2>

        </div>

        ${
          order.remarks
            ? `
              <div style="background:#f8fafc;padding:15px;margin-top:20px;">
                <strong>Order Remarks</strong>
                <p style="white-space:pre-wrap;">
                  ${escapeHtml(order.remarks)}
                </p>
              </div>
            `
            : ""
        }

        <div style="margin-top:30px;text-align:center;">

          <a href="${escapeHtml(order.approveUrl)}"
             style="display:inline-block;background:#15803d;color:#ffffff;text-decoration:none;padding:15px 24px;margin:5px;border-radius:8px;font-weight:bold;">
            Approve Order
          </a>

          <a href="${escapeHtml(order.rejectUrl)}"
             style="display:inline-block;background:#b91c1c;color:#ffffff;text-decoration:none;padding:15px 24px;margin:5px;border-radius:8px;font-weight:bold;">
            Cancel Order
          </a>

        </div>

        ${
          order.trackingUrl
            ? `
              <div style="margin-top:15px;text-align:center;">

                <a href="${escapeHtml(order.trackingUrl)}"
                   style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:15px 30px;border-radius:8px;font-weight:bold;">
                  Track Order Status
                </a>

                <p style="font-size:13px;color:#64748b;line-height:1.6;">
                  Use this link to view processing,
                  dispatch and delivery updates.
                  Tracking is available for 90 days
                  from the approval request date.
                </p>

              </div>
            `
            : ""
        }

        <p style="margin-top:25px;font-size:13px;color:#64748b;line-height:1.6;text-align:center;">
          Approval links are valid for 7 days
          from the approval request date.
          You will be asked to confirm your decision
          before the order status is changed.
        </p>

        <p style="font-size:12px;color:#64748b;text-align:center;">
          These links are confidential.
          Please do not forward this email.
        </p>

      </div>

      <div style="background:#f8fafc;padding:20px;text-align:center;color:#64748b;font-size:12px;">

        Siddhi Sales | Procurement Portal

        <p>
          This is an automatically generated email.
        </p>

      </div>

    </div>

  </body>
  </html>
  `;
}
