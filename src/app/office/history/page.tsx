import Link from "next/link";
import { Suspense } from "react";
import { requireOfficeUser } from "@/lib/office-auth";

function getStatusStyle(status: string) {
  switch (status) {
    case "submitted":
      return "bg-blue-100 text-blue-800";
    case "pending_approval":
      return "bg-orange-100 text-orange-800";
    case "approved":
      return "bg-green-100 text-green-800";
    case "processing":
      return "bg-yellow-100 text-yellow-800";
    case "dispatched":
      return "bg-purple-100 text-purple-800";
    case "delivered":
      return "bg-emerald-100 text-emerald-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    case "cancelled":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-slate-100 text-slate-800";
  }
}

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function OrderHistoryPage() {
  return (
    <Suspense
      fallback={
        <p className="p-8 font-semibold text-slate-900">
          Loading order history...
        </p>
      }
    >
      <OrderHistoryContent />
    </Suspense>
  );
}

async function OrderHistoryContent() {
  const { supabase, branch } = await requireOfficeUser();

  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, order_number, order_status, total_amount, submitted_at")
    .eq("location_id", branch.id)
    .order("submitted_at", { ascending: false });

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/office"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Office Dashboard
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Order History
          </h1>

          <p className="mt-2 text-slate-300">
            {branch.branch_name}
          </p>

        </header>

        <section className="mt-8 rounded-xl bg-white p-6">

          <h2 className="text-xl font-bold text-slate-900">
            Previous Orders
          </h2>

          <p className="mb-6 mt-2 text-sm text-slate-600">
            View your previous orders or repeat an existing
            order using current product prices.
          </p>

          {error ? (

            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              Unable to load orders. Please contact
              Siddhi Sales administration.
            </p>

          ) : !orders || orders.length === 0 ? (

            <p className="text-slate-600">
              No orders have been placed yet.
            </p>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-950 text-white">

                  <tr>
                    <th className="p-4">Order Number</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Details</th>
                    <th className="p-4">Repeat Order</th>
                  </tr>

                </thead>

                <tbody>

                  {orders.map((order) => (

                    <tr
                      key={order.id}
                      className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                    >

                      <td className="p-4 font-semibold">
                        {order.order_number}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {new Date(
                          order.submitted_at
                        ).toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </td>

                      <td className="p-4 font-semibold whitespace-nowrap">
                        &#8377;{Number(
                          order.total_amount
                        ).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      <td className="p-4">

                        <span
                          className={`inline-block rounded-full px-3 py-1 font-semibold ${getStatusStyle(order.order_status)}`}
                        >
                          {formatStatus(order.order_status)}
                        </span>

                      </td>

                      <td className="p-4">

                        <Link
                          href={`/office/history/${order.id}`}
                          className="whitespace-nowrap font-semibold text-blue-700 hover:underline"
                        >
                          View Details &rarr;
                        </Link>

                      </td>

                      <td className="p-4">

                        <Link
                          href={`/office/orders?repeat=${order.id}`}
                          className="inline-block whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800"
                        >
                          Repeat Order
                        </Link>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </div>
    </main>
  );
}