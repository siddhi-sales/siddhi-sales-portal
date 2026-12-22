
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function updateBranch(formData: FormData) {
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
    profile?.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const id = String(
    formData.get("id") || ""
  ).trim();

  const branch_name = String(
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

  const monthly_budget = Number(budgetInput);

  const activeInput = formData.get("active");
  const active = activeInput === "true";

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    redirect("/dashboard/branches");
  }

  const editPath = `/dashboard/branches/${id}/edit`;

  if (
    !branch_name ||
    !budgetInput ||
    !Number.isFinite(monthly_budget) ||
    monthly_budget < 0 ||
    !/^\d+(\.\d{1,2})?$/.test(budgetInput) ||
    (activeInput !== "true" && activeInput !== "false")
  ) {
    redirect(
      `${editPath}?error=Invalid branch details`
    );
  }

  if (!regionId) {
    redirect(
      `${editPath}?error=Please select a state`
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
      `${editPath}?error=Select a valid active state`
    );
  }

  const { data, error } = await supabase
    .from("locations")
    .update({
      branch_name,
      address: address || null,
      monthly_budget,
      region_id: state.id,
      active,
    })
    .eq("id", id)
    .select("id")
    .single();

  if (error || !data) {
    console.error("Branch update failed:", error);

    redirect(
      `${editPath}?error=` +
        encodeURIComponent(
          "Branch update failed. Check branch details and budget limits."
        )
    );
  }

  revalidatePath("/dashboard/branches");
  revalidatePath(editPath);

  redirect("/dashboard/branches");
}

export default async function EditBranchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;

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
    profile?.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const { data: branch } = await supabase
    .from("locations")
    .select(
      "id, branch_code, branch_name, address, monthly_budget, region_id, active"
    )
    .eq("id", id)
    .single();

  if (!branch) notFound();

  const { data: states, error: statesError } =
    await supabase
      .from("regions")
      .select("id, region_code, region_name")
      .eq("is_active", true)
      .order("region_name");

  const selectedState =
    states?.some(
      (state) => state.id === branch.region_id
    )
      ? branch.region_id
      : "";

  const inputClass =
    "w-full rounded-lg border border-slate-300 " +
    "bg-white px-4 py-3 text-slate-900 " +
    "outline-none focus:border-blue-600";

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-3xl">

        <Link
          href="/dashboard/branches"
          className="font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Branches
        </Link>

        <div className="mt-6 rounded-2xl bg-white p-8 shadow-sm">

          <h1 className="text-3xl font-bold text-slate-900">
            Edit Branch
          </h1>

          <p className="mt-2 text-slate-600">
            Update office details, state, budget
            and branch status.
          </p>

          {error && (
            <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
              {error}
            </div>
          )}

          {statesError && (
            <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
              Unable to load states.
            </div>
          )}

          <form
            action={updateBranch}
            className="mt-8 space-y-6"
          >

            <input
              type="hidden"
              name="id"
              value={branch.id}
            />

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Branch Code
              </label>

              <input
                value={branch.branch_code}
                readOnly
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-700"
              />

              <p className="mt-1 text-sm text-slate-500">
                Branch code is linked to the office
                login account.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Name
              </label>

              <input
                name="branch_name"
                defaultValue={branch.branch_name}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                State *
              </label>

              <select
                name="region_id"
                defaultValue={selectedState || ""}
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
                New orders will be routed to this
                state's assigned approval authority
                once the approval system is enabled.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Address
              </label>

              <textarea
                name="address"
                defaultValue={branch.address || ""}
                rows={3}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Monthly Budget (&#8377;)
              </label>

              <input
                type="number"
                name="monthly_budget"
                defaultValue={branch.monthly_budget ?? 0}
                min="0"
                step="0.01"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Branch Status
              </label>

              <select
                name="active"
                defaultValue={
                  branch.active === true ? "true" : "false"
                }
                className={inputClass}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">

              <button
                type="submit"
                disabled={!!statesError || !states?.length}
                className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                Save Changes
              </button>

              <Link
                href="/dashboard/branches"
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </Link>

            </div>

          </form>

        </div>

      </div>

    </main>
  );
}
