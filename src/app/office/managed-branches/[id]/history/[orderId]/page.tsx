import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireOfficeUser } from "@/lib/office-auth";

type OrderItem = {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
};

type OrderDetails = {
  success: boolean;
  order: {
    order_id: string;
    order_number: string;
    location_id: string;
    branch_code: string;
    branch_name: string;
    order_status: string;
    total_amount: number;
    remarks: string | null;
    submitted_at: string;
    updated_at: string;
  };
  items: OrderItem[];
};

type PageProps = {
  params: Promise<{
    id: string;
    orderId: string;
  }>;
};

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusClass(status: string) {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800";

    case "dispatched":
      return "bg-purple-100 text-purple-800";

    case "approved":
      return "bg-blue-100 text-blue-800";

    case "processing":
      return "bg-amber-100 text-amber-800";

    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-800";

    default:
      return "bg-slate-100 text-slate-800";
  }
}

export default function ManagedOrderPage(
  props: PageProps
) {
  return (
    <Suspense
      fallback={
        <p className="p-6">
          Loading order details...
        </p>
      }
    >
      <OrderContent {...props} />
    </Suspense>
  );
}

async function OrderContent({
  params,
}: PageProps) {
  const { id, orderId } = await params;

  const { supabase } = await requireOfficeUser();

  if (!validId(id) || !validId(orderId)) {
    notFound();
  }

  const { data, error } = await supabase.rpc(
    "get_managed_order_details",
    {
      p_order_id: orderId,
    }
  );

  if (error || !data) {
    notFound();
  }

  const details = data as OrderDetails;

  if (
    !details.success ||
    !details.order ||
    details.order.location_id !== id
  ) {
    notFound();
  }

  const order = details.order;

  const items = details.items || [];

  const totalQuantity = items.reduce(
    (sum, item) => sum + Number(item.quantity),
    0
  );

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">

      <div className="mx-auto max-w-6xl">

        <Link
          href={`/office/managed-branches/${id}/history`}
          className="font-semibold text-blue-700"
        >
          &larr; Back to Order History
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <h1 className="text-3xl font-bold">
                Order Details
              </h1>

              <p className="mt-2 font-semibold text-slate-600">
                {order.order_number}
              </p>

            </div>

            <span
              className={`rounded-full px-4 py-2 font-bold capitalize ${statusClass(
                order.order_status
              )}`}
            >
              {order.order_status.replace(/_/g, " ")}
            </span>

          </div>

          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900">
            Read-only access. You cannot modify,
            cancel or repeat orders for this branch.
          </div>

          {/* Branch and Order Information */}

          <div className="mt-8 grid gap-5 rounded-xl border border-slate-200 bg-slate-50 p-6 md:grid-cols-2">

            <div>

              <p className="text-sm font-medium text-slate-600">
                Branch Name
              </p>

              <p className="mt-1 font-bold">
                {order.branch_name}
              </p>

            </div>

            <div>

              <p className="text-sm font-medium text-slate-600">
                Branch Code
              </p>

              <p className="mt-1 font-bold">
                {order.branch_code}
              </p>

            </div>

            <div>

              <p className="text-sm font-medium text-slate-600">
                Order Submitted
              </p>

              <p className="mt-1 font-semibold">
                {formatDate(order.submitted_at)}
              </p>

            </div>

            <div>

              <p className="text-sm font-medium text-slate-600">
                Last Updated
              </p>

              <p className="mt-1 font-semibold">
                {formatDate(order.updated_at)}
              </p>

            </div>

          </div>

          {/* Order Summary */}

          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">

              <p className="font-semibold text-blue-800">
                Total Order Amount
              </p>

              <p className="mt-2 text-3xl font-bold text-blue-900">
                {money(order.total_amount)}
              </p>

            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">

              <p className="font-semibold text-slate-600">
                Order Line Items
              </p>

              <p className="mt-2 text-3xl font-bold">
                {items.length}
              </p>

            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">

              <p className="font-semibold text-slate-600">
                Total Quantity
              </p>

              <p className="mt-2 text-3xl font-bold">
                {totalQuantity}
              </p>

            </div>

          </div>

          {/* Ordered Products */}

          <section className="mt-10">

            <h2 className="text-xl font-bold">
              Ordered Products
            </h2>

            <div className="mt-5 overflow-x-auto">

              <table className="w-full text-left">

                <thead className="bg-slate-100">

                  <tr>

                    <th className="p-4">
                      Sr. No.
                    </th>

                    <th className="p-4">
                      SKU
                    </th>

                    <th className="p-4">
                      Product Name
                    </th>

                    <th className="p-4 text-right">
                      Quantity
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {items.map((item, index) => (

                    <tr
                      key={item.id}
                      className="border-b border-slate-200 hover:bg-slate-50"
                    >

                      <td className="p-4">
                        {index + 1}
                      </td>

                      <td className="p-4 font-medium">
                        {item.sku}
                      </td>

                      <td className="p-4 font-semibold">
                        {item.product_name}
                      </td>

                      <td className="p-4 text-right font-bold">
                        {item.quantity}
                      </td>

                    </tr>

                  ))}

                  {items.length === 0 && (

                    <tr>

                      <td
                        colSpan={4}
                        className="p-6 text-center text-slate-600"
                      >
                        No order items available.
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

          {/* Order Remarks */}

          <section className="mt-8 border-t border-slate-200 pt-6">

            <h2 className="text-xl font-bold">
              Order Remarks
            </h2>

            <div className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-5">

              {order.remarks || "No remarks provided."}

            </div>

          </section>

          <div className="mt-8">

            <Link
              href={`/office/managed-branches/${id}/history`}
              className="inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Back to Order History
            </Link>

          </div>

        </div>

      </div>

    </main>
  );
}