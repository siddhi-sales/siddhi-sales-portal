
import { Suspense } from "react";
import { connection } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getApprovalConfig } from "@/lib/approval/config";
import { verifyTrackingToken } from "@/lib/approval/tracking-token";
import { getApprovalStatusDetails } from "@/lib/order-approval-status";

type PageProps = {
  searchParams: Promise<{
    id?: string;
    token?: string;
  }>;
};

type OrderItem = {
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

function currency(value: number | null) {
  if (value == null) return "Not available";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(value));
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function Notice({ message }: { message: string }) {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">

        <img
          src="/siddhi-sales-icon.png"
          alt="Siddhi Sales"
          className="mx-auto mb-4 h-20 w-20 object-contain"
        />

        <h1 className="text-2xl font-bold text-slate-900">
          Siddhi Sales
        </h1>

        <p className="mt-5 text-slate-600">
          {message}
        </p>

      </div>
    </main>
  );
}

async function TrackingContent({
  searchParams,
}: PageProps) {

  await connection();

  const { id, token } = await searchParams;

  try {
    getApprovalConfig();

    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      typeof token !== "string" ||
      !verifyTrackingToken(id, token)
    ) {
      return (
        <Notice message="Invalid order tracking link." />
      );
    }
  } catch {
    return (
      <Notice message="Tracking service unavailable." />
    );
  }

  const admin = createAdminClient();

  const { data: order, error } = await admin.rpc(
    "get_order_tracking_details",
    {
      p_approval_id: id,
    }
  );

  if (error || !order) {
    return (
      <Notice message="This tracking link has expired or the order is unavailable." />
    );
  }

  const approvalStatus = order.approval_status;

  const status = getApprovalStatusDetails(
    approvalStatus
  );

  const approved = approvalStatus === "approved";
  const rejected = approvalStatus === "rejected";
  const pending = approvalStatus === "pending";
  const expired = approvalStatus === "expired";

  const decided = approved || rejected;

  const items: OrderItem[] = order.items || [];

  const stages = [
    {
      label: "Order Submitted",
      description: "Order received from branch",
      symbol: "\u2713",
      style: "bg-green-600 text-white",
    },
    {
      label: "State Manager Review",
      description: decided
        ? "Decision recorded"
        : expired
          ? "Approval request expired"
          : pending
            ? "Waiting for decision"
            : "Review status unavailable",
      symbol: decided ? "\u2713" : "2",
      style: decided
        ? "bg-green-600 text-white"
        : pending
          ? "bg-orange-500 text-white"
          : "bg-slate-200 text-slate-600",
    },
    {
      label: approved
        ? "Order Approved"
        : rejected
          ? "Order Rejected"
          : expired
            ? "Approval Expired"
            : "Approval Decision",

      description: approved
        ? "Approved by state manager"
        : rejected
          ? "Rejected by state manager"
          : expired
            ? "Approval request expired"
            : "Decision not yet available",

      symbol: approved
        ? "\u2713"
        : rejected
          ? "\u2715"
          : "3",

      style: approved
        ? "bg-green-600 text-white"
        : rejected
          ? "bg-red-600 text-white"
          : "bg-slate-200 text-slate-600",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">

      <div className="mx-auto max-w-6xl space-y-6">

        <header className="rounded-2xl bg-slate-950 p-8 text-white shadow-lg">

          <div className="flex items-center gap-5">

            <img
              src="/siddhi-sales-icon.png"
              alt="Siddhi Sales"
              className="h-20 w-20 object-contain"
            />

            <div>

              <h1 className="text-3xl font-bold">
                Siddhi Sales
              </h1>

              <p className="mt-1 text-slate-300">
                Procurement Order Tracking
              </p>

            </div>

          </div>

        </header>

        <section className="rounded-2xl bg-white p-6 shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-sm text-slate-500">
                Order Number
              </p>

              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {order.order_number}
              </h2>

            </div>

            <div>

              <p className="mb-2 text-sm text-slate-500">
                Approval Status
              </p>

              <span
                className={`inline-block rounded-full px-4 py-2 font-semibold ${status.style}`}
              >
                {status.label}
              </span>

            </div>

          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {[
              ["Branch", order.branch_name],
              ["Branch Code", order.branch_code],
              ["State", order.state_name],
              ["Requested By", order.requested_by],
              ["State Manager", order.manager_name],
              ["Submitted On", formatDate(order.submitted_at)],
              ["Decision Date", formatDate(order.decided_at)],
              ["Last Updated", formatDate(order.updated_at)],
              ["Total Amount", currency(order.total_amount)],
            ].map(([label, value]) => (

              <div key={label}>

                <p className="text-sm text-slate-500">
                  {label}
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {value || "Not available"}
                </p>

              </div>

            ))}

          </div>

        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-bold text-slate-900">
            Approval Progress
          </h2>

          <div className="mt-8 grid gap-6 sm:grid-cols-3">

            {stages.map((stage) => (

              <div
                key={stage.label}
                className="flex flex-col items-center rounded-xl border border-slate-200 p-5 text-center"
              >

                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full text-xl font-bold ${stage.style}`}
                >
                  {stage.symbol}
                </div>

                <p className="mt-4 font-semibold text-slate-900">
                  {stage.label}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  {stage.description}
                </p>

              </div>

            ))}

          </div>

          {approved && (

            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5 text-green-800">

              <p className="font-bold">
                Order Approved
              </p>

              <p className="mt-2 text-sm">
                The state manager has approved this order.
                Please contact Siddhi Sales for further
                fulfilment and delivery information.
              </p>

            </div>

          )}

          {pending && (

            <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5 text-orange-800">

              <p className="font-bold">
                Awaiting State Manager Approval
              </p>

              <p className="mt-2 text-sm">
                The approval decision has not yet been
                recorded.
              </p>

            </div>

          )}

          {rejected && (

            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">

              <p className="font-bold">
                Order Rejected
              </p>

              <p className="mt-2 text-sm">
                The state manager has rejected this order.
                The order will not proceed.
              </p>

            </div>

          )}

          {expired && (

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-slate-700">

              <p className="font-bold">
                Approval Expired
              </p>

              <p className="mt-2 text-sm">
                Please contact Siddhi Sales for assistance.
              </p>

            </div>

          )}

          {!approved && !rejected && !pending && !expired && (

            <p className="mt-6 text-sm text-slate-600">
              Approval information is currently unavailable.
            </p>

          )}

          <p className="mt-6 text-sm text-slate-500">
            Approval status reflects the recorded state
            manager decision. Refresh this page to see
            the latest update.
          </p>

        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Ordered Products
          </h2>

          <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="bg-slate-100 text-slate-700">

                <tr>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Product Name</th>
                  <th className="p-4 text-right">Quantity</th>
                  <th className="p-4 text-right">Unit Price</th>
                  <th className="p-4 text-right">Total</th>
                </tr>

              </thead>

              <tbody>

                {items.map((item, index) => (

                  <tr
                    key={`${item.sku}-${index}`}
                    className="border-b border-slate-200 text-slate-800"
                  >

                    <td className="p-4">
                      {item.sku}
                    </td>

                    <td className="p-4 font-medium">
                      {item.product_name}
                    </td>

                    <td className="p-4 text-right">
                      {item.quantity}
                    </td>

                    <td className="p-4 text-right">
                      {currency(item.unit_price)}
                    </td>

                    <td className="p-4 text-right font-semibold">
                      {currency(item.line_total)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          <div className="ml-auto mt-6 max-w-sm space-y-3">

            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{currency(order.subtotal)}</span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>Total GST</span>
              <span>{currency(order.total_gst)}</span>
            </div>

            <div className="flex justify-between border-t border-slate-300 pt-4 text-xl font-bold text-slate-900">
              <span>Grand Total</span>
              <span>{currency(order.total_amount)}</span>
            </div>

          </div>

          {order.remarks && (

            <div className="mt-6 rounded-xl bg-slate-50 p-5">

              <h3 className="font-semibold text-slate-900">
                Order Remarks
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {order.remarks}
              </p>

            </div>

          )}

        </section>

        <footer className="py-5 text-center text-sm text-slate-500">

          Siddhi Sales Procurement Portal

          <p className="mt-2">
            Confidential order tracking link.
            Please do not forward.
          </p>

        </footer>

      </div>

    </main>
  );
}

export const metadata = {
  title: "Order Tracking | Siddhi Sales",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

export default function TrackingPage(
  props: PageProps
) {
  return (
    <Suspense
      fallback={
        <Notice message="Loading order details..." />
      }
    >
      <TrackingContent {...props} />
    </Suspense>
  );
}
