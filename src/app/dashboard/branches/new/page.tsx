
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export default async function NewBranchPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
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
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const { data: states, error: statesError } =
    await supabase
      .from("regions")
      .select("id, region_code, region_name")
      .eq("is_active", true)
      .order("region_name");

  async function addBranch(formData: FormData) {
    "use server";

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
      profile.is_active !== true
    ) {
      redirect("/");
    }

    const branchCode = String(
      formData.get("branch_code") || ""
    ).trim().toUpperCase();

    const branchName = String(
      formData.get("branch_name") || ""
    ).trim();

    const address = String(
      formData.get("address") || ""
    ).trim();

    const regionId = String(
      formData.get("region_id") || ""
    ).trim();

    const budgetInput = String(
      formData.get("monthly_budget") || ""
    ).trim();

    const budgetValue = Number(budgetInput);

    if (!branchCode || !branchName) {
      redirect(
        "/dashboard/branches/new?error=Branch code and office name are required"
      );
    }

    if (
      !budgetInput ||
      !Number.isFinite(budgetValue) ||
      budgetValue < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(budgetInput)
    ) {
      redirect(
        "/dashboard/branches/new?error=Enter a valid monthly budget"
      );
    }

    if (!regionId) {
      redirect(
        "/dashboard/branches/new?error=Please select a state"
      );
    }

    const { data: state, error: stateError } =
      await supabase
        .from("regions")
        .select("id")
        .eq("id", regionId)
        .eq("is_active", true)
        .single();

    if (stateError || !state) {
      redirect(
        "/dashboard/branches/new?error=Select a valid active state"
      );
    }

    const { error } = await supabase
      .from("locations")
      .insert({
        branch_code: branchCode,
        branch_name: branchName,
        address: address || null,
        monthly_budget: budgetValue,
        region_id: state.id,
        active: true,
      });

    if (error) {
      console.error("Branch creation failed:", error);

      redirect(
        "/dashboard/branches/new?error=" +
          encodeURIComponent(
            error.code === "23505"
              ? "Branch code already exists"
              : "Unable to create branch"
          )
      );
    }

    revalidatePath("/dashboard/branches");
    redirect("/dashboard/branches");
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 " +
    "bg-white px-4 py-3 text-slate-900 " +
    "placeholder:text-slate-500 outline-none " +
    "focus:border-blue-600";

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">

        <Link
          href="/dashboard/branches"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Branches
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">
          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Add New Branch
          </h1>

          <p className="mt-2 text-slate-300">
            Register a new office location.
          </p>
        </header>

        <section className="mt-8 rounded-xl bg-white p-6 md:p-8">

          <h2 className="mb-6 text-xl font-bold text-slate-900">
            Branch Information
          </h2>

          {params.error && (
            <p className="mb-5 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {params.error}
            </p>
          )}

          {statesError && (
            <p className="mb-5 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              Unable to load states.
            </p>
          )}

          <form action={addBranch} className="space-y-5">

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Branch Code *
              </label>

              <input
                type="text"
                name="branch_code"
                required
                placeholder="Example: MH003"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Name *
              </label>

              <input
                type="text"
                name="branch_name"
                required
                placeholder="Example: Mumbai Office 1"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                State *
              </label>

              <select
                name="region_id"
                defaultValue=""
                required
                className={inputClass}
              >
                <option value="" disabled>
                  Select State
                </option>

                {states?.map((state) => (
                  <option key={state.id} value={state.id}>
                    {state.region_name} ({state.region_code})
                  </option>
                ))}
              </select>

              <p className="mt-2 text-sm text-slate-500">
                Determines the state manager responsible
                for order approvals.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Address
              </label>

              <textarea
                name="address"
                rows={3}
                placeholder="Enter complete office address"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Monthly Budget (&#8377;) *
              </label>

              <input
                type="number"
                name="monthly_budget"
                min="0"
                step="0.01"
                required
                placeholder="Example: 50000"
                className={inputClass}
              />
            </div>

            <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
              New branches will be created as Active.
              The selected state will determine the
              approval authority.
            </div>

            <div className="flex flex-wrap gap-3 pt-3">

              <button
                type="submit"
                disabled={!!statesError || !states?.length}
                className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                Save Branch
              </button>

              <Link
                href="/dashboard/branches"
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </Link>

            </div>

          </form>

        </section>

      </div>
    </main>
  );
}
