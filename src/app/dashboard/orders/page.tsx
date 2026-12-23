
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getApprovalStatusDetails } from "@/lib/order-approval-status";

type ApprovalRecord = {
  order_id: string;
  approval_status: string;
  decided_at: string | null;
};

export default async function AllOrdersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.role !== "owner" ||
    !profile.is_active
  ) {
    redirect("/");
  }

  const { data: orders, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, total_amount, submitted_at, location_id"
    )
    .order("submitted_at", { ascending: false });

  const locationIds = [
    ...new Set(
      (orders || []).map((order) => order.location_id)
    ),
  ];

  const { data: locations } = locationIds.length
    ? await supabase
        .from("locations")
        .select("id, branch_name, branch_code")
        .in("id", locationIds)
    : { data: [] };

  const locationMap = new Map(
    (locations || []).map((location) => [
      location.id,
      location,
    ])
  );

  const orderIds = (orders || []).map(
    (order) => order.id
  );

  const approvalMap = new Map<string, ApprovalRecord>();

  let approvalLoadFailed = false;

  if (orderIds.length > 0) {
    const {
      data: approvals,
      error: approvalError,
    } = await supabase.rpc(
      "get_order_approval_statuses",
      {
        p_order_ids: orderIds,
      }
    );

    if (approvalError) {
      approvalLoadFailed = true;
    } else {
      for (const approval of
        (approvals || []) as ApprovalRecord[]) {
        approvalMap.set(
          approval.order_id,
          approval
        );
      }
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Owner Dashboard
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            All Orders
          </h1>

          <p className="mt-2 text-slate-300">
            Monitor orders and state manager approval
            decisions across all offices.
          </p>

        </header>

        <section className="mt-8 rounded-xl bg-white p-6">

          <h2 className="mb-2 text-xl font-bold text-slate-900">
            Order Records
          </h2>

          <p className="mb-5 text-sm text-slate-600">
            Approval statuses are automatically updated
            according to the respective state manager's
            decision.
          </p>

          {approvalLoadFailed && (
            <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              Approval statuses are temporarily unavailable.
              Please refresh the page.
            </p>
          )}

          {error ? (

            <p className="text-red-700">
              Unable to load orders.
            </p>

          ) : !orders || orders.length === 0 ? (

            <p className="text-slate-600">
              No orders have been submitted yet.
            </p>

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
                    <th className="p-4">Approval Status</th>
                    <th className="p-4">Actions</th>
                  </tr>

                </thead>

                <tbody>

                  {orders.map((order) => {

                    const location = locationMap.get(
                      order.location_id
                    );

                    const approval = approvalMap.get(
                      order.id
                    );

                    const status = getApprovalStatusDetails(
                      approval?.approval_status
                    );

                    return (

                      <tr
                        key={order.id}
                        className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                      >

                        <td className="p-4 font-semibold">
                          {order.order_number}
                        </td>

                        <td className="p-4">
                          {location?.branch_name || "Unknown"}
                        </td>

                        <td className="p-4">
                          {location?.branch_code || "-"}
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
                            className={`inline-block whitespace-nowrap rounded-full px-3 py-1 font-semibold ${status.style}`}
                          >
                            {status.label}
                          </span>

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
