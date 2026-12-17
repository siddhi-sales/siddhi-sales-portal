import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOfficeUser } from "@/lib/office-auth";

type ManagedBranch = {
  location_id: string;
  branch_code: string;
  branch_name: string;
  can_manage_budget: boolean;
  can_view_budget_utilisation: boolean;
};

type BranchBudget = {
  monthly_budget: number | null;
  utilised_budget: number | null;
  remaining_budget: number | null;
  utilisation_percentage: number | null;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

async function saveBudget(formData: FormData) {
  "use server";

  const { supabase } = await requireOfficeUser();

  const id = String(
    formData.get("location_id") || ""
  );

  if (!validId(id)) {
    redirect("/office/managed-branches");
  }

  const page =
    `/office/managed-branches/${id}/budget`;

  const rawBudget = String(
    formData.get("monthly_budget") || ""
  ).trim();

  if (
    !/^\d+(\.\d{1,2})?$/.test(rawBudget) ||
    !Number.isFinite(Number(rawBudget)) ||
    Number(rawBudget) < 0
  ) {
    redirect(
      `${page}?error=Enter+a+valid+budget+amount`
    );
  }

  if (formData.get("confirm_budget") !== "yes") {
    redirect(
      `${page}?error=Please+confirm+the+budget+change`
    );
  }

  const { data: branchData, error: branchError } =
    await supabase.rpc("get_managed_branches");

  const branches =
    (branchData || []) as ManagedBranch[];

  const branch = branches.find(
    (item) => item.location_id === id
  );

  if (
    branchError ||
    !branch ||
    !branch.can_manage_budget
  ) {
    redirect("/office/managed-branches");
  }

  const { error } = await supabase.rpc(
    "update_branch_budget",
    {
      p_location_id: id,
      p_new_budget: Number(rawBudget),
    }
  );

  if (error) {
    const message =
      branch.can_view_budget_utilisation &&
      error.message.includes("already utilised")
        ? error.message
        : "Unable to update budget. Check your permissions and the available budget limit.";

    redirect(
      `${page}?error=${encodeURIComponent(message)}`
    );
  }

  revalidatePath(page);
  revalidatePath("/office");
  revalidatePath("/office/managed-branches");
  revalidatePath("/dashboard/branches");
  revalidatePath("/dashboard/budgets");

  redirect(`${page}?success=1`);
}

export default function ManagedBudgetPage(
  props: PageProps
) {
  return (
    <Suspense
      fallback={
        <p className="p-6">
          Loading branch budget...
        </p>
      }
    >
      <BudgetContent {...props} />
    </Suspense>
  );
}

async function BudgetContent({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const messages = await searchParams;

  const { supabase } = await requireOfficeUser();

  if (!validId(id)) {
    notFound();
  }

  const { data: branchData, error: branchError } =
    await supabase.rpc("get_managed_branches");

  const branches =
    (branchData || []) as ManagedBranch[];

  const branch = branches.find(
    (item) => item.location_id === id
  );

  if (
    branchError ||
    !branch ||
    !branch.can_manage_budget
  ) {
    notFound();
  }

  const { data: budgetData, error: budgetError } =
    await supabase.rpc(
      "get_managed_branch_budget",
      {
        p_location_id: id,
      }
    );

  const budget =
    budgetData as BranchBudget | null;

  const canEdit =
    !budgetError &&
    budget !== null &&
    budget.monthly_budget !== null;

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">

      <div className="mx-auto max-w-4xl">

        <Link
          href="/office/managed-branches"
          className="font-semibold text-blue-700"
        >
          &larr; Back to Managed Branches
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold">
            Change Branch Budget
          </h1>

          <p className="mt-3 text-xl font-semibold">
            {branch.branch_name}
          </p>

          <p className="mt-1 text-slate-600">
            Branch Code: {branch.branch_code}
          </p>

          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900">

            You have been authorised by Siddhi Sales
            to modify this branch's monthly budget.

          </div>

          {messages.success === "1" && (

            <div className="mt-6 rounded-lg border border-green-300 bg-green-50 p-4 font-semibold text-green-800">

              Branch budget updated successfully.

            </div>

          )}

          {messages.error && (

            <div className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 font-semibold text-red-800">

              {messages.error}

            </div>

          )}

          {!canEdit ? (

            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">

              Unable to load branch budget.

            </div>

          ) : budget && (

            <>

              <div className="mt-8 grid gap-4 md:grid-cols-3">

                {budget.monthly_budget !== null && (

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">

                    <p className="font-semibold text-blue-800">
                      Current Budget
                    </p>

                    <p className="mt-2 text-2xl font-bold text-blue-900">
                      {money(budget.monthly_budget)}
                    </p>

                  </div>

                )}

                {branch.can_view_budget_utilisation &&
                  budget.utilised_budget !== null && (

                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">

                    <p className="font-semibold text-amber-800">
                      Utilised Budget
                    </p>

                    <p className="mt-2 text-2xl font-bold text-amber-900">
                      {money(budget.utilised_budget)}
                    </p>

                  </div>

                )}

                {branch.can_view_budget_utilisation &&
                  budget.remaining_budget !== null && (

                  <div className="rounded-xl border border-green-200 bg-green-50 p-5">

                    <p className="font-semibold text-green-800">
                      Remaining Budget
                    </p>

                    <p className="mt-2 text-2xl font-bold text-green-900">
                      {money(budget.remaining_budget)}
                    </p>

                  </div>

                )}

              </div>

              <form
                action={saveBudget}
                className="mt-8 space-y-6 border-t border-slate-200 pt-6"
              >

                <input
                  type="hidden"
                  name="location_id"
                  value={id}
                />

                <div>

                  <label
                    htmlFor="monthly_budget"
                    className="mb-2 block text-lg font-bold"
                  >
                    New Monthly Budget (INR)
                  </label>

                  <input
                    id="monthly_budget"
                    name="monthly_budget"
                    type="number"
                    min={
                      branch.can_view_budget_utilisation
                        ? budget.utilised_budget ?? 0
                        : 0
                    }
                    step="0.01"
                    defaultValue={
                      budget.monthly_budget ?? 0
                    }
                    required
                    className="w-full rounded-lg border border-slate-400 bg-white p-4 text-xl font-semibold text-slate-900 outline-none focus:border-blue-600"
                  />

                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">

                  <p className="font-bold">
                    Important Budget Rules
                  </p>

                  <ul className="mt-3 list-disc space-y-2 pl-5">

                    <li>
                      The budget cannot be negative.
                    </li>

                    <li>
                      The budget cannot be reduced below
                      the amount already utilised.
                    </li>

                    <li>
                      The updated budget applies immediately
                      to future order submissions.
                    </li>

                    <li>
                      Every successful budget change is
                      recorded in the audit log.
                    </li>

                    <li>
                      Existing orders will remain unchanged.
                    </li>

                  </ul>

                </div>

                <label className="flex items-start gap-3 font-medium">

                  <input
                    type="checkbox"
                    name="confirm_budget"
                    value="yes"
                    required
                    className="mt-1 h-5 w-5 accent-blue-700"
                  />

                  I confirm that I want to change
                  the monthly budget of this branch.

                </label>

                <div className="flex flex-wrap gap-4">

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
                  >
                    Update Monthly Budget
                  </button>

                  <Link
                    href="/office/managed-branches"
                    className="rounded-lg border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </Link>

                </div>

              </form>

            </>

          )}

        </div>

      </div>

    </main>
  );
}