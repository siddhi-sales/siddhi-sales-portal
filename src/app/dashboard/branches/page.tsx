
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function BranchesPage() {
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

  const { data: branches, error } = await supabase
    .from("locations")
    .select(
      "id, branch_code, branch_name, region_id, address, monthly_budget, active"
    )
    .order("branch_name", { ascending: true });

  const { data: states, error: statesError } =
    await supabase
      .from("regions")
      .select("id, region_code, region_name");

  const stateMap = new Map(
    (states || []).map((state) => [
      state.id,
      state.region_name,
    ])
  );

  const totalBranches = branches?.length || 0;

  const activeBranches =
    branches?.filter((branch) => branch.active).length || 0;

  const inactiveBranches =
    totalBranches - activeBranches;

  const totalBudget =
    branches?.reduce(
      (total, branch) =>
        total + Number(branch.monthly_budget || 0),
      0
    ) || 0;

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard"
          className="font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Dashboard
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Branch Management
            </h1>

            <p className="mt-2 text-slate-600">
              Manage office details, states, budgets and branch status.
            </p>
          </div>

          <Link
            href="/dashboard/branches/new"
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
          >
            + Add New Branch
          </Link>

        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">
              Total Branches
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalBranches}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">
              Active Branches
            </p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {activeBranches}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">
              Inactive Branches
            </p>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {inactiveBranches}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">
              Total Monthly Budget
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(totalBudget)}
            </p>
          </div>

        </div>

        {error && (
          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            Unable to load branch information.
          </div>
        )}

        {statesError && (
          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            Unable to load state information.
          </div>
        )}

        <div className="mt-8 overflow-hidden rounded-xl bg-white shadow-sm">

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-200 text-slate-800">

                <tr>
                  <th className="px-5 py-4">Branch Code</th>
                  <th className="px-5 py-4">Office Name</th>
                  <th className="px-5 py-4">State</th>
                  <th className="px-5 py-4">Address</th>
                  <th className="px-5 py-4">Monthly Budget</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>

              </thead>

              <tbody>

                {branches?.map((branch) => (

                  <tr
                    key={branch.id}
                    className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                  >

                    <td className="px-5 py-4 font-semibold">
                      {branch.branch_code}
                    </td>

                    <td className="px-5 py-4 font-medium">
                      {branch.branch_name}
                    </td>

                    <td className="px-5 py-4">

                      {statesError ? (
                        <span className="text-slate-500">
                          Unavailable
                        </span>
                      ) : branch.region_id &&
                        stateMap.has(branch.region_id) ? (
                        <span className="whitespace-nowrap rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                          {stateMap.get(branch.region_id)}
                        </span>
                      ) : (
                        <span className="whitespace-nowrap rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                          Not Assigned
                        </span>
                      )}

                    </td>

                    <td className="px-5 py-4">
                      {branch.address || "-"}
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      {formatCurrency(
                        Number(branch.monthly_budget || 0)
                      )}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          branch.active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {branch.active ? "Active" : "Inactive"}
                      </span>

                    </td>

                    <td className="px-5 py-4">

                      <Link
                        href={`/dashboard/branches/${branch.id}/edit`}
                        className="inline-block whitespace-nowrap rounded-lg bg-blue-100 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-200"
                      >
                        Edit Branch
                      </Link>

                    </td>

                  </tr>

                ))}

                {!branches?.length && !error && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No branches found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </div>

      </div>

    </main>
  );
}
