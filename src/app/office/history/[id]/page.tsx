
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireOfficeUser } from "@/lib/office-auth";
import { getApprovalStatusDetails } from "@/lib/order-approval-status";

type PageProps = {
  params: Promise<{ id: string }>;
};

type ApprovalRecord = {
  order_id: string;
  approval_status: string;
  decided_at: string | null;
};

export default function OrderDetailsPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <p className="p-8 font-semibold text-slate-900">
          Loading order details...
        </p>
      }
    >
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}

async function OrderDetailsContent({
  params,
}: PageProps) {

  const { id } = await params;

  const { supabase, branch } = await requireOfficeUser();

  const validId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!validId.test(id)) {
    notFound();
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, order_number, total_amount, remarks, submitted_at"
    )
    .eq("id", id)
    .eq("location_id", branch.id)
    .single();

  if (orderError || !order) {
    return (
      <main className="min-h-screen bg-slate-100 p-8">

        <h1 className="text-2xl font-bold text-slate-900">
          Order not found
        </h1>

        <p className="mt-2 text-slate-600">
          This order is unavailable or you do not have
          permission to view it.
        </p>

        <Link
          href="/office/history"
          className="mt-4 inline-block font-semibold text-blue-700"
        >
          &larr; Back to Order History
        </Link>

      </main>
    );
  }

  const {
    data: approvalData,
    error: approvalError,
  } = await supabase.rpc(
    "get_order_approval_statuses",
    {
      p_order_ids: [order.id],
    }
  );

  const approval = approvalError
    ? undefined
    : ((approvalData || []) as ApprovalRecord[]).find(
        (record) => record.order_id === order.id
      );

  const status = getApprovalStatusDetails(
    approval?.approval_status
  );

  const { data: items, error: itemsError } = await supabase
    .from("order_items")
    .select(
      "id, product_name, sku, quantity, unit_price, line_total"
    )
    .eq("order_id", order.id);

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/office/history"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Order History
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">

          <div className="flex flex-wrap items-center justify-between gap-5">

            <div>

              <p className="text-sm text-slate-300">
                Siddhi Sales
              </p>

              <h1 className="mt-2 text-3xl font-bold">
                Order Details
              </h1>

              <p className="mt-2 text-slate-300">
                {order.order_number}
              </p>

            </div>

            {!itemsError && items && items.length > 0 && (
              <Link
                href={`/office/orders?repeat=${order.id}`}
                className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700"
              >
                Repeat Order
              </Link>
            )}

          </div>

        </header>

        <section className="mt-8 grid gap-5 rounded-xl bg-white p-6 md:grid-cols-3">

          <div>

            <p className="text-sm text-slate-500">
              Office
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {branch.branch_name}
            </p>

          </div>

          <div>

            <p className="text-sm text-slate-500">
              Order Date
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {new Date(
                order.submitted_at
              ).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}
            </p>

          </div>

          <div>

            <p className="text-sm text-slate-500">
              Approval Status
            </p>

            <span
              className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${status.style}`}
            >
              {status.label}
            </span>

          </div>

          {approval?.decided_at && (

            <div>

              <p className="text-sm text-slate-500">
                Decision Date and Time
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {new Date(
                  approval.decided_at
                ).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </p>

            </div>

          )}

          {approvalError && (

            <p className="text-sm text-amber-700 md:col-span-3">
              Unable to retrieve the approval decision.
              Please refresh the page.
            </p>

          )}

        </section>

        <section className="mt-8 rounded-xl bg-white p-6">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Products Ordered
          </h2>

          {itemsError ? (

            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              Unable to load product details.
            </p>

          ) : !items || items.length === 0 ? (

            <p className="text-slate-600">
              No product details found.
            </p>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-950 text-white">

                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Quantity</th>
                    <th className="p-4">Unit Price</th>
                    <th className="p-4">Total</th>
                  </tr>

                </thead>

                <tbody>

                  {items.map((item) => (

                    <tr
                      key={item.id}
                      className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                    >

                      <td className="p-4 font-semibold">
                        {item.product_name}
                      </td>

                      <td className="p-4">
                        {item.sku}
                      </td>

                      <td className="p-4">
                        {item.quantity}
                      </td>

                      <td className="p-4">
                        &#8377;{Number(item.unit_price).toFixed(2)}
                      </td>

                      <td className="p-4 font-semibold">
                        &#8377;{Number(item.line_total).toFixed(2)}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          <div className="mt-6 border-t border-slate-200 pt-5 text-right">

            <p className="text-sm text-slate-500">
              Order Total
            </p>

            <p className="mt-1 text-2xl font-bold text-blue-800">
              &#8377;{Number(
                order.total_amount
              ).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>

          </div>

          <div className="mt-6">

            <p className="text-sm font-semibold text-slate-700">
              Order Remarks
            </p>

            <p className="mt-2 whitespace-pre-wrap text-slate-600">
              {order.remarks || "No remarks provided."}
            </p>

          </div>

          {!itemsError && items && items.length > 0 && (

            <div className="mt-8 rounded-xl border border-blue-200 bg-blue-50 p-6">

              <h3 className="text-lg font-bold text-blue-900">
                Need the same products again?
              </h3>

              <p className="mt-2 text-sm text-blue-800">
                Repeat this order to automatically select
                your previous products and quantities.
                You can make changes before submitting.
                Current prices and budget limits will apply.
              </p>

              <Link
                href={`/office/orders?repeat=${order.id}`}
                className="mt-4 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
              >
                Repeat Order &rarr;
              </Link>

            </div>

          )}

        </section>

      </div>
    </main>
  );
}
