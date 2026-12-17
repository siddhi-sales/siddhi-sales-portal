
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function OwnerOrderDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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

  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !order) {
    return (
      <main className="min-h-screen bg-slate-100 p-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Order not found
        </h1>
        <Link href="/dashboard/orders" className="mt-4 inline-block text-blue-700">
          Back to All Orders
        </Link>
      </main>
    );
  }

  const { data: branch } = await supabase
    .from("locations")
    .select("branch_name, branch_code, address")
    .eq("id", order.location_id)
    .single();

  const { data: items, error: itemsError } = await supabase
    .from("order_items")
    .select("product_name, sku, quantity, unit_price, line_total")
    .eq("order_id", order.id);

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard/orders"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          ← Back to All Orders
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">
          <p className="text-sm text-slate-300">Siddhi Sales</p>
          <h1 className="mt-2 text-3xl font-bold">Order Details</h1>
          <p className="mt-2 text-slate-300">{order.order_number}</p>
        </header>

        <section className="mt-8 grid gap-5 rounded-xl bg-white p-6 md:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">Office</p>
            <p className="mt-1 font-semibold text-slate-900">
              {branch?.branch_name || "Unknown"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Branch Code</p>
            <p className="mt-1 font-semibold text-slate-900">
              {branch?.branch_code || "—"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Order Date</p>
            <p className="mt-1 font-semibold text-slate-900">
              {new Date(order.submitted_at).toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Order Status</p>
            <p className="mt-1 font-semibold capitalize text-blue-800">
              {order.order_status.replaceAll("_", " ")}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Office Address</p>
            <p className="mt-1 font-semibold text-slate-900">
              {branch?.address || "Not provided"}
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-xl bg-white p-6">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Products Ordered
          </h2>

          {itemsError ? (
            <p className="text-red-700">Unable to load product details.</p>
          ) : !items || items.length === 0 ? (
            <p className="text-slate-600">No products found.</p>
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
                  {items.map((item, index) => (
                    <tr key={index} className="border-b text-slate-800">
                      <td className="p-4 font-semibold">{item.product_name}</td>
                      <td className="p-4">{item.sku}</td>
                      <td className="p-4">{item.quantity}</td>
                      <td className="p-4">₹{Number(item.unit_price).toFixed(2)}</td>
                      <td className="p-4 font-semibold">
                        ₹{Number(item.line_total).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 border-t pt-5 text-right">
            <p className="text-sm text-slate-500">Order Total</p>
            <p className="mt-1 text-2xl font-bold text-blue-800">
              ₹{Number(order.total_amount).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>

          <div className="mt-6">
            <p className="font-semibold text-slate-700">Order Remarks</p>
            <p className="mt-2 text-slate-600">
              {order.remarks || "No remarks provided."}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
