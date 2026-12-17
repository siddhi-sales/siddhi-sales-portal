import Link from "next/link";
import { Suspense } from "react";
import { requireOfficeUser } from "@/lib/office-auth";
import BudgetSummary, { type BranchBudget } from "./budget-summary";

export default function OfficeDashboard() {
  return (
    <Suspense
      fallback={
        <div className="p-8 font-semibold text-slate-900">
          Loading dashboard...
        </div>
      }
    >
      <OfficeDashboardContent />
    </Suspense>
  );
}

async function OfficeDashboardContent() {
  const { supabase, profile, branch } =
    await requireOfficeUser();

  const [managedResult, budgetResult] =
    await Promise.all([
      supabase.rpc("get_managed_branches"),
      supabase.rpc("get_my_branch_budget"),
    ]);

  const managedBranches = managedResult.data;
  const managedError = managedResult.error;

  const budget = budgetResult.data as BranchBudget | null;

  const managedCount = Array.isArray(managedBranches)
    ? managedBranches.length
    : 0;

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-6xl">

        <header className="rounded-xl bg-slate-950 p-6 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Purchase Manager Dashboard
          </h1>

          <p className="mt-2 text-slate-300">
            Welcome, {profile.full_name}
          </p>

        </header>

        {/* Primary Branch Details */}

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">

          <h2 className="text-xl font-bold text-slate-900">
            Your Office
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-3">

            <div>
              <p className="text-sm font-medium text-slate-600">
                Office Name
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {branch.branch_name}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-600">
                Branch Code
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {branch.branch_code}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-600">
                Address
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {branch.address || "Not provided"}
              </p>
            </div>

          </div>

        </section>

        {/* Dashboard Navigation */}

        <section className="mt-8">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Quick Actions
          </h2>

          <div className={`grid gap-5 ${
            !managedError && managedCount > 0
              ? "md:grid-cols-2 lg:grid-cols-4"
              : "md:grid-cols-3"
          }`}>

            {/* View Products */}

            <Link
              href="/office/products"
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">

                <svg
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3 3 8l9 5 9-5-9-5Z" />
                  <path d="M3 8v9l9 5 9-5V8" />
                  <path d="M12 13v9" />
                </svg>

              </div>

              <h2 className="text-xl font-bold text-slate-900">
                View Products
              </h2>

              <p className="mt-2 flex-1 text-slate-600">
                Browse available stationery products.
              </p>

              <p className="mt-5 font-semibold text-blue-700">
                Open Products &rarr;
              </p>

            </Link>

            {/* Place Order */}

            <Link
              href="/office/orders"
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-700">

                <svg
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 3h3l3 13h12l2-10H6" />
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="19" cy="21" r="1" />
                </svg>

              </div>

              <h2 className="text-xl font-bold text-slate-900">
                Place an Order
              </h2>

              <p className="mt-2 flex-1 text-slate-600">
                Select products and submit a new order
                for your branch.
              </p>

              <p className="mt-5 font-semibold text-blue-700">
                Create Order &rarr;
              </p>

            </Link>

            {/* Order History */}

            <Link
              href="/office/history"
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700">

                <svg
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 1 9 9" />
                  <path d="M3 5v7h7" />
                  <path d="M12 7v5l4 2" />
                </svg>

              </div>

              <h2 className="text-xl font-bold text-slate-900">
                Order History
              </h2>

              <p className="mt-2 flex-1 text-slate-600">
                View previous orders, check their status
                and repeat orders.
              </p>

              <p className="mt-5 font-semibold text-blue-700">
                View Order History &rarr;
              </p>

            </Link>

            {/* Managed Branches */}

            {!managedError && managedCount > 0 && (

              <Link
                href="/office/managed-branches"
                className="flex flex-col rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm transition hover:border-blue-600 hover:shadow-md"
              >

                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-200 text-blue-800">

                  <svg
                    width="25"
                    height="25"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="4" y="3" width="16" height="19" rx="1" />
                    <path d="M9 22v-5h6v5" />
                    <path d="M8 7h2M14 7h2M8 11h2M14 11h2" />
                  </svg>

                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  Managed Branches
                </h2>

                <p className="mt-2 flex-1 text-slate-600">
                  Monitor additional branches according
                  to your assigned permissions.
                </p>

                <div className="mt-4">

                  <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">

                    {managedCount}{" "}
                    {managedCount === 1
                      ? "Branch Assigned"
                      : "Branches Assigned"}

                  </span>

                </div>

                <p className="mt-5 font-semibold text-blue-700">
                  Open Managed Branches &rarr;
                </p>

              </Link>

            )}

          </div>

        </section>

        {managedError && (

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">

            Additional branch information is currently
            unavailable. Please contact Siddhi Sales
            if the problem continues.

          </div>

        )}

        {/* Monthly Budget Overview */}

        {budgetResult.error || !budget ? (

          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6">

            <h2 className="text-lg font-bold text-red-900">
              Budget Information Unavailable
            </h2>

            <p className="mt-2 text-red-800">
              Unable to retrieve your current monthly
              budget. Please refresh the page or
              contact Siddhi Sales.
            </p>

          </div>

        ) : (

          <BudgetSummary budget={budget} />

        )}

      </div>

    </main>
  );
}