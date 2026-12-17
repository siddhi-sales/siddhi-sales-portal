import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type HistoryRow = {
  month_start: string;
  branch_id: string;
  branch_code: string;
  branch_name: string;
  total_orders: number;
  total_expenditure: number;
  delivered_orders: number;
  delivered_value: number;
};

type Branch = {
  id: string;
  branch_code: string;
  branch_name: string;
};

type SearchParams = {
  months?: string;
  branch?: string;
};

function currency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function monthLabel(value: string) {
  return new Date(
    `${value}T00:00:00Z`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-10">
          <p className="font-semibold text-slate-700">
            Loading expenditure history...
          </p>
        </main>
      }
    >
      <HistoryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HistoryContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    profile?.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const params = await searchParams;

  const requestedMonths = Number(params.months || 12);

  const months = [3, 6, 12, 24, 36].includes(
    requestedMonths
  )
    ? requestedMonths
    : 12;

  const requestedBranch =
    typeof params.branch === "string"
      ? params.branch
      : "all";

  const [
    historyResult,
    branchesResult,
    budgetResult,
  ] = await Promise.all([
    supabase
      .rpc("get_monthly_expenditure_history", {
        p_months: months,
      })
      .range(0, 999),

    supabase
      .from("locations")
      .select("id, branch_code, branch_name")
      .order("branch_name"),

    supabase.rpc("get_branch_budget_summary"),
  ]);

  const history = (historyResult.data || []) as HistoryRow[];

  const branchMap = new Map<string, Branch>();

  for (const branch of branchesResult.data || []) {
    branchMap.set(branch.id, branch);
  }

  for (const branch of budgetResult.data || []) {
    branchMap.set(branch.branch_id, {
      id: branch.branch_id,
      branch_code: branch.branch_code,
      branch_name: branch.branch_name,
    });
  }

  for (const row of history) {
    branchMap.set(row.branch_id, {
      id: row.branch_id,
      branch_code: row.branch_code,
      branch_name: row.branch_name,
    });
  }

  const branches = Array.from(
    branchMap.values()
  ).sort((a, b) =>
    a.branch_name.localeCompare(b.branch_name)
  );

  const selectedBranch =
    requestedBranch === "all" ||
    branchMap.has(requestedBranch)
      ? requestedBranch
      : "all";

  const filteredHistory = history.filter(
    (row) =>
      selectedBranch === "all" ||
      row.branch_id === selectedBranch
  );

  const now = new Date();

  const monthlyData = Array.from(
    { length: months },
    (_, index) => {
      const date = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() - months + 1 + index,
          1
        )
      );

      const key = date.toISOString().slice(0, 10);

      return {
        month: key,
        orders: 0,
        expenditure: 0,
        deliveredOrders: 0,
        deliveredValue: 0,
      };
    }
  );

  const monthlyMap = new Map(
    monthlyData.map((row) => [row.month, row])
  );

  for (const row of filteredHistory) {
    const month = monthlyMap.get(row.month_start);

    if (!month) continue;

    month.orders += Number(row.total_orders || 0);

    month.expenditure += Number(
      row.total_expenditure || 0
    );

    month.deliveredOrders += Number(
      row.delivered_orders || 0
    );

    month.deliveredValue += Number(
      row.delivered_value || 0
    );
  }

  const totalOrders = monthlyData.reduce(
    (sum, row) => sum + row.orders,
    0
  );

  const totalExpenditure = monthlyData.reduce(
    (sum, row) => sum + row.expenditure,
    0
  );

  const deliveredOrders = monthlyData.reduce(
    (sum, row) => sum + row.deliveredOrders,
    0
  );

  const deliveredValue = monthlyData.reduce(
    (sum, row) => sum + row.deliveredValue,
    0
  );

  const averageExpenditure =
    totalExpenditure / months;

  const highestMonth = [...monthlyData].sort(
    (a, b) => b.expenditure - a.expenditure
  )[0];

  const maximumValue = Math.max(
    1,
    ...monthlyData.map((row) => row.expenditure)
  );

  const cards = [
    {
      label: "Total Expenditure",
      value: currency(totalExpenditure),
      color: "text-blue-700",
    },
    {
      label: "Total Orders",
      value: totalOrders,
      color: "text-slate-900",
    },
    {
      label: "Average Monthly Expenditure",
      value: currency(averageExpenditure),
      color: "text-slate-900",
    },
    {
      label: "Delivered Order Value",
      value: currency(deliveredValue),
      color: "text-green-700",
    },
    {
      label: "Delivered Orders",
      value: deliveredOrders,
      color: "text-green-700",
    },
    {
      label: "Highest Expenditure Month",
      value:
        highestMonth && highestMonth.expenditure > 0
          ? monthLabel(highestMonth.month)
          : "N/A",
      color: "text-orange-600",
    },
  ];

  const error =
    historyResult.error ||
    branchesResult.error ||
    budgetResult.error;

  const possiblyTruncated =
    history.length >= 1000;

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard/budgets"
          className="font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Budget Management
        </Link>

        <header className="mt-6 rounded-xl bg-slate-950 p-7 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Historical Expenditure
          </h1>

          <p className="mt-2 text-slate-300">
            Monitor monthly procurement expenditure
            and branch-wise order performance.
          </p>

        </header>

        {error || possiblyTruncated ? (

          <div className="mt-6 rounded-xl bg-red-100 p-5 text-red-700">

            {possiblyTruncated
              ? "Too many expenditure records to display safely. Please select a shorter period."
              : "Unable to load expenditure history. Please try again."}

            <Link
              href="/dashboard/budgets/history?months=3"
              className="mt-3 block font-semibold underline"
            >
              View Last 3 Months
            </Link>

          </div>

        ) : (

          <>

            <form
              action="/dashboard/budgets/history"
              method="GET"
              className="mt-8 rounded-xl bg-white p-6 shadow-sm"
            >

              <h2 className="mb-5 text-xl font-bold text-slate-900">
                Expenditure Filters
              </h2>

              <div className="grid gap-4 md:grid-cols-2">

                <div>

                  <label
                    htmlFor="months"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Select Period
                  </label>

                  <select
                    id="months"
                    name="months"
                    defaultValue={months}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900"
                  >

                    <option value={3}>
                      Last 3 Months
                    </option>

                    <option value={6}>
                      Last 6 Months
                    </option>

                    <option value={12}>
                      Last 12 Months
                    </option>

                    <option value={24}>
                      Last 24 Months
                    </option>

                    <option value={36}>
                      Last 36 Months
                    </option>

                  </select>

                </div>

                <div>

                  <label
                    htmlFor="branch"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Select Branch
                  </label>

                  <select
                    id="branch"
                    name="branch"
                    defaultValue={selectedBranch}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900"
                  >

                    <option value="all">
                      All Branches
                    </option>

                    {branches.map((branch) => (

                      <option
                        key={branch.id}
                        value={branch.id}
                      >
                        {branch.branch_code} - {branch.branch_name}
                      </option>

                    ))}

                  </select>

                </div>

              </div>

              <div className="mt-5 flex flex-wrap gap-3">

                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
                >
                  Apply Filters
                </button>

                <Link
                  href="/dashboard/budgets/history"
                  className="rounded-lg bg-slate-200 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-300"
                >
                  Clear Filters
                </Link>

              </div>

            </form>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {cards.map((card) => (

                <div
                  key={card.label}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >

                  <p className="text-sm font-medium text-slate-600">
                    {card.label}
                  </p>

                  <p className={`mt-2 text-2xl font-bold ${card.color}`}>
                    {card.value}
                  </p>

                </div>

              ))}

            </div>

            <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">

              <h2 className="text-xl font-bold text-slate-900">
                Monthly Expenditure Trend
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                Procurement order value for each month.
              </p>

              <div className="mt-6 space-y-5">

                {monthlyData.map((row) => (

                  <div key={row.month}>

                    <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">

                      <span className="font-semibold text-slate-700">
                        {monthLabel(row.month)}
                      </span>

                      <span className="font-semibold text-blue-700">
                        {currency(row.expenditure)}
                      </span>

                    </div>

                    <div className="h-5 overflow-hidden rounded-lg bg-slate-100">

                      <div
                        className="h-full rounded-lg bg-blue-600"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              (row.expenditure / maximumValue) * 100
                            )
                          )}%`,
                        }}
                      />

                    </div>

                  </div>

                ))}

              </div>

            </section>

            <section className="mt-8 overflow-hidden rounded-xl bg-white shadow-sm">

              <div className="border-b border-slate-200 p-6">

                <h2 className="text-xl font-bold text-slate-900">
                  Monthly Expenditure Breakdown
                </h2>

                <p className="mt-2 text-sm text-slate-600">
                  Detailed procurement summary for the
                  selected period and branch.
                </p>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-slate-200 text-slate-800">

                    <tr>
                      <th className="px-5 py-4">
                        Month
                      </th>

                      <th className="px-5 py-4">
                        Total Orders
                      </th>

                      <th className="px-5 py-4">
                        Total Expenditure
                      </th>

                      <th className="px-5 py-4">
                        Delivered Orders
                      </th>

                      <th className="px-5 py-4">
                        Delivered Value
                      </th>
                    </tr>

                  </thead>

                  <tbody>

                    {[...monthlyData].reverse().map((row) => (

                      <tr
                        key={row.month}
                        className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                      >

                        <td className="whitespace-nowrap px-5 py-4 font-semibold">
                          {monthLabel(row.month)}
                        </td>

                        <td className="px-5 py-4">
                          {row.orders}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-700">
                          {currency(row.expenditure)}
                        </td>

                        <td className="px-5 py-4">
                          {row.deliveredOrders}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-green-700">
                          {currency(row.deliveredValue)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                  <tfoot className="bg-slate-100 font-bold text-slate-900">

                    <tr>

                      <td className="px-5 py-4">
                        Total
                      </td>

                      <td className="px-5 py-4">
                        {totalOrders}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {currency(totalExpenditure)}
                      </td>

                      <td className="px-5 py-4">
                        {deliveredOrders}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {currency(deliveredValue)}
                      </td>

                    </tr>

                  </tfoot>

                </table>

              </div>

            </section>

            <section className="mt-6 rounded-xl bg-white p-5 shadow-sm">

              <h3 className="font-bold text-slate-900">
                Expenditure Calculation Notes
              </h3>

              <p className="mt-3 text-sm text-slate-600">
                Cancelled and rejected orders are excluded.
                Expenditure is based on submitted order values,
                not confirmed invoice payments.
              </p>

              <p className="mt-2 text-sm text-slate-600">
                Months without orders are displayed as zero.
                The selected period includes the current month.
              </p>

              <p className="mt-2 text-sm text-slate-600">
                Delivered values reflect the current delivery
                status of orders submitted in each month.
              </p>

            </section>

          </>

        )}

      </div>

    </main>
  );
}