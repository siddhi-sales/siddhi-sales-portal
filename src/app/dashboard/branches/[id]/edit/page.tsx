
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function updateBranch(formData: FormData) {
  "use server";

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") redirect("/");

  const id = String(formData.get("id") || "");
  const branch_name = String(
    formData.get("branch_name") || ""
  ).trim();

  const address = String(
    formData.get("address") || ""
  ).trim();

  const budgetInput = String(
    formData.get("monthly_budget") || ""
  ).trim();

  const monthly_budget = Number(budgetInput);
  const active = formData.get("active") === "true";

  if (
    !id ||
    !branch_name ||
    !budgetInput ||
    !Number.isFinite(monthly_budget) ||
    monthly_budget < 0
  ) {
    redirect(
      `/dashboard/branches/${id}/edit?error=Invalid branch details`
    );
  }

  const { data, error } = await supabase
    .from("locations")
    .update({
      branch_name,
      address,
      monthly_budget,
      active,
    })
    .eq("id", id)
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      `/dashboard/branches/${id}/edit?error=${encodeURIComponent(
        error?.message || "Branch update failed"
      )}`
    );
  }

  revalidatePath("/dashboard/branches");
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

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") redirect("/");

  const { data: branch } = await supabase
    .from("locations")
    .select("*")
    .eq("id", id)
    .single();

  if (!branch) notFound();

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-3xl">

        <Link
          href="/dashboard/branches"
          className="font-semibold text-blue-700 hover:underline"
        >
          ← Back to Branches
        </Link>

        <div className="mt-6 rounded-2xl bg-white p-8 shadow-sm">

          <h1 className="text-3xl font-bold text-slate-900">
            Edit Branch
          </h1>

          <p className="mt-2 text-slate-600">
            Update office details, budget and branch status.
          </p>

          {error && (
            <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
              {error}
            </div>
          )}

          <form action={updateBranch} className="mt-8 space-y-6">

            <input type="hidden" name="id" value={branch.id} />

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
                Branch code is linked to the office login account.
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Address
              </label>

              <textarea
                name="address"
                defaultValue={branch.address || ""}
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Monthly Budget (₹)
              </label>

              <input
                type="number"
                name="monthly_budget"
                defaultValue={branch.monthly_budget ?? 0}
                min="0"
                step="0.01"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Branch Status
              </label>

              <select
                name="active"
                defaultValue={String(branch.active)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="flex gap-4 pt-4">

              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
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
