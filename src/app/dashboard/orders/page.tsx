
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StatusSelector from "./status-selector";

export default async function AllOrdersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "owner") redirect("/");

  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, order_number, order_status, total_amount, submitted_at, location_id")
    .order("submitted_at", { ascending: false });

  const locationIds = [
    ...new Set((orders || []).map((order) => order.location_id)),
  ];

  const { data: locations } = locationIds.length
    ? await supabase
        .from("locations")
        .select("id, branch_name, branch_code")
        .in("id", locationIds)
    : { data: [] };

  const locationMap = new Map(
    (locations || []).map((location) => [location.id, location])
  );

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          ← Back to Owner Dashboard
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">
          <p className="text-sm text-slate-300">Siddhi Sales</p>
          <h1 className="mt-2 text-3xl font-bold">All Orders</h1>
          <p className="mt-2 text-slate-300">
            Monitor orders submitted by all offices.
          </p>
        </header>

        <section className="mt-8 rounded-xl bg-white p-6">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Order Records
          </h2>

          {error ? (
            <p className="text-red-700">
              Unable to load orders: {error.message}
            </p>
          ) : !orders || orders.length === 0 ? (
            <p className="text-slate-600">No orders have been submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-4">Order Number</th>
                    <th className="p-4">Office</th>
                    <th className="p-4">Branch Code</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => {
                    const location = locationMap.get(order.location_id);

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-slate-200 text-slate-800"
                      >
                        <td className="p-4 font-semibold">
                          {order.order_number}
                        </td>

                        <td className="p-4">
                          {location?.branch_name || "Unknown"}
                        </td>

                        <td className="p-4">
                          {location?.branch_code || "—"}
                        </td>

                        <td className="p-4">
                          {new Date(order.submitted_at).toLocaleDateString("en-IN")}
                        </td>

                        <td className="p-4 font-semibold">
                          ₹{Number(order.total_amount).toLocaleString("en-IN")}
                        </td>

                        <td className="p-4">
                          <StatusSelector
                            orderId={order.id}
                            currentStatus={order.order_status}
                          />
                        </td>

                        <td className="p-4">
                          <div className="flex flex-col gap-2">
                            <Link
                              href={`/dashboard/orders/${order.id}`}
                              className="rounded-lg bg-blue-700 px-3 py-2 text-center font-semibold text-white hover:bg-blue-800"
                            >
                              View Order
                            </Link>

                            <button
                              type="button"
                              disabled
                              title="Invoice generation will be configured later"
                              className="cursor-not-allowed rounded-lg bg-slate-200 px-3 py-2 font-semibold text-slate-500"
                            >
                              Generate Invoice
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
