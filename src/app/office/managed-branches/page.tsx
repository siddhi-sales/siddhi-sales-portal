import Link from "next/link";
import { Suspense } from "react";
import { requireOfficeUser } from "@/lib/office-auth";

type ManagedBranch = {
  location_id: string;
  branch_code: string;
  branch_name: string;
  address: string | null;
  can_view_branch: boolean;
  can_view_order_history: boolean;
  can_view_budget: boolean;
  can_view_budget_utilisation: boolean;
  can_manage_budget: boolean;
};

type BranchBudget = {
  monthly_budget: number | null;
  utilised_budget: number | null;
  remaining_budget: number | null;
  utilisation_percentage: number | null;
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function ManagedBranchesPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading branches...</p>}>
      <ManagedBranchesContent />
    </Suspense>
  );
}

async function ManagedBranchesContent() {
  const { supabase } = await requireOfficeUser();

  const { data, error } = await supabase.rpc(
    "get_managed_branches"
  );

  const branches = (data || []) as ManagedBranch[];

  const branchesWithBudgets = await Promise.all(
    branches.map(async (branch) => {
      let budget: BranchBudget | null = null;
      let budgetError = false;

      if (
        branch.can_view_budget ||
        branch.can_view_budget_utilisation ||
        branch.can_manage_budget
      ) {
        const result = await supabase.rpc(
          "get_managed_branch_budget",
          {
            p_location_id: branch.location_id,
          }
        );

        budget = result.data as BranchBudget | null;
        budgetError = Boolean(result.error);
      }

      return {
        ...branch,
        budget,
        budgetError,
      };
    })
  );

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">

      <div className="mx-auto max-w-6xl">

        <Link
          href="/office"
          className="font-semibold text-blue-700"
        >
          &larr; Back to Office Dashboard
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold">
            Managed Branches
          </h1>

          <p className="mt-2 text-slate-600">
            Monitor additional branches assigned to you
            by Siddhi Sales.
          </p>

          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900">
            You can only access the information authorised
            by Siddhi Sales. You cannot place orders,
            cancel orders or change order statuses
            for these branches.
          </div>

          {error ? (
            <div className="mt-6 rounded-lg bg-red-50 p-5 text-red-800">
              Unable to load managed branches.
            </div>
          ) : branches.length === 0 ? (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">

              <h2 className="text-lg font-bold">
                No Additional Branches Assigned
              </h2>

              <p className="mt-2 text-slate-600">
                Additional branches will appear here
                when authority is granted by Siddhi Sales.
              </p>

            </div>
          ) : (
            <div className="mt-8 space-y-6">

              {branchesWithBudgets.map((branch) => (
                <div
                  key={branch.location_id}
                  className="rounded-xl border border-slate-300 p-6"
                >

                  <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>

                      <h2 className="text-2xl font-bold">
                        {branch.branch_name}
                      </h2>

                      <p className="mt-1 font-medium text-slate-600">
                        Branch Code: {branch.branch_code}
                      </p>

                    </div>

                    <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-800">
                      Authorised Branch
                    </span>

                  </div>

                  {branch.can_view_branch && (
                    <div className="mt-5 rounded-lg bg-slate-50 p-4">

                      <p className="text-sm font-semibold text-slate-600">
                        Branch Address
                      </p>

                      <p className="mt-1 font-medium">
                        {branch.address || "Not available"}
                      </p>

                    </div>
                  )}

                  {branch.budgetError && (
                    <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-800">
                      Unable to load branch budget.
                    </div>
                  )}

                  {branch.budget && (
                    <>

                      <div className="mt-6 grid gap-4 md:grid-cols-3">

                        {branch.budget.monthly_budget != null && (
                          <div className="rounded-lg border border-blue-200 bg-blue-50 p-5">

                            <p className="font-semibold text-blue-800">
                              Monthly Budget
                            </p>

                            <p className="mt-2 text-2xl font-bold text-blue-900">
                              {money(branch.budget.monthly_budget)}
                            </p>

                          </div>
                        )}

                        {branch.budget.utilised_budget != null && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">

                            <p className="font-semibold text-amber-800">
                              Utilised Budget
                            </p>

                            <p className="mt-2 text-2xl font-bold text-amber-900">
                              {money(branch.budget.utilised_budget)}
                            </p>

                          </div>
                        )}

                        {branch.budget.remaining_budget != null && (
                          <div className="rounded-lg border border-green-200 bg-green-50 p-5">

                            <p className="font-semibold text-green-800">
                              Remaining Budget
                            </p>

                            <p className="mt-2 text-2xl font-bold text-green-900">
                              {money(branch.budget.remaining_budget)}
                            </p>

                          </div>
                        )}

                      </div>

                      {branch.budget.utilisation_percentage != null && (
                        <div className="mt-6">

                          <div className="mb-2 flex justify-between font-semibold">

                            <span>Budget Utilisation</span>

                            <span>
                              {branch.budget.utilisation_percentage}%
                            </span>

                          </div>

                          <div className="h-3 overflow-hidden rounded-full bg-slate-200">

                            <div
                              className={`h-full rounded-full ${
                                branch.budget.utilisation_percentage >= 90
                                  ? "bg-red-600"
                                  : branch.budget.utilisation_percentage >= 70
                                    ? "bg-amber-500"
                                    : "bg-blue-600"
                              }`}
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    branch.budget.utilisation_percentage
                                  )
                                )}%`,
                              }}
                            />

                          </div>

                        </div>
                      )}

                    </>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3">

                {branch.can_view_order_history && (
  <Link
    href={`/office/managed-branches/${branch.location_id}/history`}
    className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
  >
    View Order History
  </Link>
)}

                   {branch.can_manage_budget && (
  <Link
    href={`/office/managed-branches/${branch.location_id}/budget`}
    className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
  >
    Change Budget
  </Link>
)}

                  </div>

                </div>
              ))}

            </div>
          )}

        </div>

      </div>

    </main>
  );
}