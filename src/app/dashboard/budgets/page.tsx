import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BudgetFilters from "./budget-filters";

type BranchBudget = {
  branch_id: string;
  branch_code: string;
  branch_name: string;
  active: boolean;
  monthly_budget: number | null;
  utilised_budget: number;
  remaining_budget: number | null;
  utilisation_percentage: number | null;
  monthly_orders: number;
};

type SearchParams = {
  search?: string;
  status?: string;
  sort?: string;
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function getBudgetStatus(branch: BranchBudget) {
  const budget = Number(branch.monthly_budget || 0);
  const used = Number(branch.utilised_budget || 0);
  const percentage = Number(
    branch.utilisation_percentage || 0
  );

  if (!branch.active) return "inactive";

  if (branch.monthly_budget === null || budget < 0) {
    return "unconfigured";
  }

  if (used > budget) return "over";

  if (used >= budget) return "exhausted";

  if (percentage >= 80) return "warning";

  return "within";
}

const statusDetails = {
  inactive: {
    label: "Inactive",
    badge: "bg-slate-200 text-slate-700",
    bar: "bg-slate-400",
  },
  unconfigured: {
    label: "Not Configured",
    badge: "bg-slate-200 text-slate-700",
    bar: "bg-slate-400",
  },
  over: {
    label: "Over Budget",
    badge: "bg-red-100 text-red-700",
    bar: "bg-red-600",
  },
  exhausted: {
    label: "Exhausted",
    badge: "bg-red-100 text-red-700",
    bar: "bg-red-600",
  },
  warning: {
    label: "Approaching Limit",
    badge: "bg-orange-100 text-orange-700",
    bar: "bg-orange-500",
  },
  within: {
    label: "Within Budget",
    badge: "bg-green-100 text-green-700",
    bar: "bg-green-600",
  },
};

function compareNumbers(
  a: number | null,
  b: number | null,
  ascending = false
) {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;

  return ascending
    ? Number(a) - Number(b)
    : Number(b) - Number(a);
}

export default function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-10">
          <p className="font-semibold text-slate-700">
            Loading budget information...
          </p>
        </main>
      }
    >
      <BudgetContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BudgetContent({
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

  const search =
    typeof params.search === "string"
      ? params.search.trim().toLowerCase()
      : "";

  const selectedStatus =
    typeof params.status === "string"
      ? params.status
      : "all";

  const selectedSort =
    typeof params.sort === "string"
      ? params.sort
      : "name";

  const { data, error } = await supabase.rpc(
    "get_branch_budget_summary"
  );

  const branches = (data || []) as BranchBudget[];

  const activeBranches = branches.filter(
    (branch) => branch.active
  );

  const totalBudget = activeBranches.reduce(
    (sum, branch) =>
      sum + Number(branch.monthly_budget || 0),
    0
  );

  const totalUsed = activeBranches.reduce(
    (sum, branch) =>
      sum + Number(branch.utilised_budget || 0),
    0
  );

  const totalRemaining = totalBudget - totalUsed;

  const totalUtilisation =
    totalBudget > 0
      ? (totalUsed / totalBudget) * 100
      : null;

  const warningBranches = activeBranches.filter(
    (branch) =>
      Number(branch.monthly_budget || 0) > 0 &&
      Number(branch.utilisation_percentage || 0) >= 80
  ).length;

  const exhaustedBranches = activeBranches.filter(
    (branch) =>
      branch.monthly_budget !== null &&
      Number(branch.monthly_budget) >= 0 &&
      Number(branch.utilised_budget) >=
        Number(branch.monthly_budget)
  ).length;

  const filteredBranches = branches.filter((branch) => {
    const matchesSearch =
      !search ||
      branch.branch_name.toLowerCase().includes(search) ||
      branch.branch_code.toLowerCase().includes(search);

    if (!matchesSearch) return false;

    if (selectedStatus === "all") return true;

    if (selectedStatus === "active") {
      return branch.active;
    }

    if (selectedStatus === "inactive") {
      return !branch.active;
    }

    return getBudgetStatus(branch) === selectedStatus;
  });

  filteredBranches.sort((a, b) => {
    switch (selectedSort) {
      case "code":
        return a.branch_code.localeCompare(b.branch_code);

      case "budget":
        return compareNumbers(
          a.monthly_budget,
          b.monthly_budget
        );

      case "used":
        return compareNumbers(
          a.utilised_budget,
          b.utilised_budget
        );

      case "remaining":
        return compareNumbers(
          a.remaining_budget,
          b.remaining_budget,
          true
        );

      case "utilisation":
        return compareNumbers(
          a.utilisation_percentage,
          b.utilisation_percentage
        );

      case "orders":
        return compareNumbers(
          a.monthly_orders,
          b.monthly_orders
        );

      default:
        return a.branch_name.localeCompare(b.branch_name);
    }
  });

  const cards = [
    {
      label: "Total Monthly Allocation",
      value: formatCurrency(totalBudget),
      color: "text-slate-900",
    },
    {
      label: "Utilised Budget",
      value: formatCurrency(totalUsed),
      color: "text-blue-700",
    },
    {
      label: "Remaining Budget",
      value: formatCurrency(totalRemaining),
      color:
        totalRemaining < 0
          ? "text-red-700"
          : "text-green-700",
    },
    {
      label: "Budget Utilisation",
      value:
        totalUtilisation === null
          ? "N/A"
          : `${totalUtilisation.toFixed(2)}%`,
      color: "text-slate-900",
    },
    {
      label: "Branches At or Above 80%",
      value: warningBranches,
      color: "text-orange-600",
    },
    {
      label: "Budget Exhausted",
      value: exhaustedBranches,
      color: "text-red-700",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard"
          className="font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Dashboard
        </Link>

        <header className="mt-6 rounded-xl bg-slate-950 p-6 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Budget Management
          </h1>

          <p className="mt-2 text-slate-300">
            Monitor current monthly branch budgets,
            order commitments and remaining balances.
          </p>

        </header>

        {error ? (

          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            Unable to load budget information.
            Please try again.
          </div>

        ) : (

          <>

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
                Overall Budget Utilisation
              </h2>

              <div className="mt-5 flex justify-between text-sm font-semibold text-slate-700">

                <span>
                  {formatCurrency(totalUsed)} utilised
                </span>

                <span>
                  {totalUtilisation === null
                    ? "N/A"
                    : `${totalUtilisation.toFixed(2)}%`}
                </span>

              </div>

              <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-200">

                <div
                  className={`h-full rounded-full ${
                    totalUtilisation === null
                      ? "bg-slate-400"
                      : totalUtilisation >= 100
                      ? "bg-red-600"
                      : totalUtilisation >= 80
                      ? "bg-orange-500"
                      : "bg-green-600"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, totalUtilisation || 0)
                    )}%`,
                  }}
                />

              </div>

              <p className="mt-3 text-sm text-slate-500">
                Total allocation: {formatCurrency(totalBudget)}
              </p>

            </section>

            <Suspense
              fallback={
                <div className="mt-8 rounded-xl bg-white p-6 text-slate-600">
                  Loading filters...
                </div>
              }
            >
              <BudgetFilters
                key={JSON.stringify([
                  params.search,
                  params.status,
                  params.sort,
                ])}
              />
            </Suspense>

            <section className="mt-8 overflow-hidden rounded-xl bg-white shadow-sm">

              <div className="border-b border-slate-200 p-6">

                <h2 className="text-xl font-bold text-slate-900">
                  Branch-wise Budget Overview
                </h2>

                <p className="mt-2 text-sm text-slate-600">
                  Live monthly budget utilisation for each office.
                </p>

                <p className="mt-3 text-sm font-semibold text-blue-700">
                  Showing {filteredBranches.length} of{" "}
                  {branches.length} branches
                </p>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-slate-200 text-slate-800">

                    <tr>
                      <th className="px-4 py-4">Branch Code</th>
                      <th className="px-4 py-4">Office Name</th>
                      <th className="px-4 py-4">Monthly Budget</th>
                      <th className="px-4 py-4">Utilised</th>
                      <th className="px-4 py-4">Remaining</th>
                      <th className="px-4 py-4">Orders</th>
                      <th className="px-4 py-4">Utilisation</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-4 py-4">Actions</th>
                    </tr>

                  </thead>

                  <tbody>

                    {filteredBranches.map((branch) => {

                      const budget = Number(
                        branch.monthly_budget || 0
                      );

                      const used = Number(
                        branch.utilised_budget || 0
                      );

                      const remaining =
                        branch.remaining_budget === null
                          ? null
                          : Number(branch.remaining_budget);

                      const percentage = Number(
                        branch.utilisation_percentage || 0
                      );

                      const status = getBudgetStatus(branch);

                      const details = statusDetails[status];

                      return (

                        <tr
                          key={branch.branch_id}
                          className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                        >

                          <td className="px-4 py-4 font-semibold">
                            {branch.branch_code}
                          </td>

                          <td className="px-4 py-4 font-medium">
                            {branch.branch_name}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 font-semibold">
                            {branch.monthly_budget === null
                              ? "Not set"
                              : formatCurrency(budget)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 font-semibold text-blue-700">
                            {formatCurrency(used)}
                          </td>

                          <td
                            className={`whitespace-nowrap px-4 py-4 font-semibold ${
                              remaining === null
                                ? "text-slate-500"
                                : remaining < 0
                                ? "text-red-700"
                                : "text-green-700"
                            }`}
                          >
                            {remaining === null
                              ? "N/A"
                              : formatCurrency(remaining)}
                          </td>

                          <td className="px-4 py-4">
                            {branch.monthly_orders}
                          </td>

                          <td className="min-w-36 px-4 py-4">

                            <p className="mb-2 text-xs font-semibold">
                              {budget > 0
                                ? `${percentage.toFixed(2)}%`
                                : "N/A"}
                            </p>

                            <div className="h-2 overflow-hidden rounded-full bg-slate-200">

                              <div
                                className={`h-full rounded-full ${details.bar}`}
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(0, percentage)
                                  )}%`,
                                }}
                              />

                            </div>

                          </td>

                          <td className="px-4 py-4">

                            <span
                              className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${details.badge}`}
                            >
                              {details.label}
                            </span>

                          </td>

                          <td className="px-4 py-4">

                            <Link
                              href={`/dashboard/branches/${branch.branch_id}/edit`}
                              className="inline-block whitespace-nowrap rounded-lg bg-blue-100 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-200"
                            >
                              Edit Budget
                            </Link>

                          </td>

                        </tr>

                      );

                    })}

                    {filteredBranches.length === 0 && (

                      <tr>

                        <td
                          colSpan={9}
                          className="px-5 py-10 text-center text-slate-500"
                        >

                          <p className="font-semibold">
                            No matching branches found.
                          </p>

                          <p className="mt-2 text-sm">
                            Try changing your search or filters.
                          </p>

                          <Link
                            href="/dashboard/budgets"
                            className="mt-4 inline-block rounded-lg bg-blue-100 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-200"
                          >
                            Clear All Filters
                          </Link>

                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </section>

            <section className="mt-6 rounded-xl bg-white p-5 shadow-sm">

              <h3 className="font-bold text-slate-900">
                Budget Status Guide
              </h3>

              <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">

                <span className="rounded-full bg-green-100 px-3 py-2 text-green-700">
                  Within Budget: Below 80%
                </span>

                <span className="rounded-full bg-orange-100 px-3 py-2 text-orange-700">
                  Approaching Limit: 80% to Below 100%
                </span>

                <span className="rounded-full bg-red-100 px-3 py-2 text-red-700">
                  Exhausted: 100% or Above
                </span>

                <span className="rounded-full bg-slate-200 px-3 py-2 text-slate-700">
                  Inactive / Not Configured
                </span>

              </div>

              <p className="mt-4 text-sm text-slate-500">
                Summary cards include active branches only.
                Cancelled and rejected orders are excluded
                from budget utilisation.
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Search and filters affect the branch table only.
                Overall budget totals remain unchanged.
              </p>

            </section>

          </>

        )}

      </div>

    </main>
  );
}