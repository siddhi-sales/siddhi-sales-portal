import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireOfficeUser } from "@/lib/office-auth";

type Order = {
  order_id: string;
  order_number: string;
  order_status: string;
  total_amount: number;
  remarks: string | null;
  submitted_at: string;
};

type ManagedBranch = {
  location_id: string;
  branch_code: string;
  branch_name: string;
  can_view_order_history: boolean;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};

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

export default function ManagedHistoryPage(
  props: PageProps
) {
  return (
    <Suspense
      fallback={
        <p className="p-6">
          Loading order history...
        </p>
      }
    >
      <HistoryContent {...props} />
    </Suspense>
  );
}

async function HistoryContent({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = await searchParams;

  const { supabase } = await requireOfficeUser();

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    notFound();
  }

  const { data: branchData, error: branchError } =
    await supabase.rpc("get_managed_branches");

  if (branchError) {
    return (
      <main className="p-8 text-red-800">
        Unable to verify branch authority.
      </main>
    );
  }

  const branches =
    (branchData || []) as ManagedBranch[];

  const branch = branches.find(
    (item) => item.location_id === id
  );

  if (!branch || !branch.can_view_order_history) {
    notFound();
  }

  const requestedPage = Number(query.page || 1);

  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage >= 1 &&
    requestedPage <= 100000
      ? requestedPage
      : 1;

  const pageSize = 25;

  const { data, error } = await supabase.rpc(
    "get_managed_branch_orders",
    {
      p_location_id: id,
      p_limit: pageSize + 1,
      p_offset: (page - 1) * pageSize,
    }
  );

  const results = (data || []) as Order[];

  const hasNextPage = results.length > pageSize;

  const orders = results.slice(0, pageSize);

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">

      <div className="mx-auto max-w-6xl">

        <Link
          href="/office/managed-branches"
          className="font-semibold text-blue-700"
        >
          &larr; Back to Managed Branches
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold">
            Order History
          </h1>

          <p className="mt-2 text-xl font-semibold">
            {branch.branch_name}
          </p>

          <p className="mt-1 text-slate-600">
            Branch Code: {branch.branch_code}
          </p>

          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 font-medium text-blue-900">

            Read-only access. You cannot place,
            repeat, cancel or modify orders
            for this branch.

          </div>

          {error ? (

            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">
              Unable to load order history.
            </div>

          ) : orders.length === 0 ? (

            <div className="mt-6 rounded-lg bg-slate-50 p-8 text-center">

              <h2 className="text-xl font-bold">
                No Orders Found
              </h2>

              <p className="mt-2 text-slate-600">
                No orders are available on this page.
              </p>

            </div>

          ) : (

            <div className="mt-8 overflow-x-auto">

              <table className="w-full text-left">

                <thead className="bg-slate-100">

                  <tr>

                    <th className="p-4">
                      Order Number
                    </th>

                    <th className="p-4">
                      Date
                    </th>

                    <th className="p-4">
                      Amount
                    </th>

                    <th className="p-4">
                      Status
                    </th>

                    <th className="p-4">
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {orders.map((order) => (

                    <tr
                      key={order.order_id}
                      className="border-b border-slate-200 hover:bg-slate-50"
                    >

                      <td className="p-4 font-semibold">
                        {order.order_number}
                      </td>

                      <td className="p-4 text-sm">
                        {formatDate(order.submitted_at)}
                      </td>

                      <td className="p-4 font-bold">
                        {money(order.total_amount)}
                      </td>

                      <td className="p-4">

                        <span
                          className={`inline-block rounded-full px-3 py-2 text-xs font-bold capitalize ${statusClass(
                            order.order_status
                          )}`}
                        >
                          {order.order_status.replace(
                            /_/g,
                            " "
                          )}
                        </span>

                      </td>

                      <td className="p-4">

                      <Link
  href={`/office/managed-branches/${id}/history/${order.order_id}`}
  className="inline-block rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
>
  View Order
</Link>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          {!error && (

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

              {page > 1 ? (

                <Link
                  href={`/office/managed-branches/${id}/history?page=${page - 1}`}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold"
                >
                  &larr; Previous
                </Link>

              ) : <div />}

              <p className="font-semibold text-slate-600">
                Page {page}
              </p>

              {hasNextPage ? (

                <Link
                  href={`/office/managed-branches/${id}/history?page=${page + 1}`}
                  className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white"
                >
                  Next &rarr;
                </Link>

              ) : <div />}

            </div>

          )}

        </div>

      </div>

    </main>
  );
}