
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
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "owner") redirect("/");

  async function addBranch(formData: FormData) {
    "use server";

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/");

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "owner") redirect("/");

    const branchCode = String(formData.get("branch_code") || "")
      .trim()
      .toUpperCase();

    const branchName = String(formData.get("branch_name") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const budgetValue = Number(formData.get("monthly_budget"));

    if (!branchCode || !branchName) {
      redirect("/dashboard/branches/new?error=Branch%20code%20and%20office%20name%20are%20required");
    }

    if (!Number.isFinite(budgetValue) || budgetValue < 0) {
      redirect("/dashboard/branches/new?error=Enter%20a%20valid%20monthly%20budget");
    }

    const { error } = await supabase.from("locations").insert({
      branch_code: branchCode,
      branch_name: branchName,
      address: address || null,
      monthly_budget: budgetValue,
      region_id: null,
      active: true,
    });

    if (error) {
      redirect(
        `/dashboard/branches/new?error=${encodeURIComponent(error.message)}`
      );
    }

    revalidatePath("/dashboard/branches");
    redirect("/dashboard/branches");
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/branches"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          ← Back to Branches
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">
          <p className="text-sm text-slate-300">Siddhi Sales</p>
          <h1 className="mt-2 text-3xl font-bold">Add New Branch</h1>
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

          <form action={addBranch} className="space-y-5">
            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Branch Code *
              </label>
              <input
                type="text"
                name="branch_code"
                required
                placeholder="Example: MH002"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600"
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Office Address
              </label>
              <textarea
                name="address"
                rows={3}
                placeholder="Enter complete office address"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-800">
                Monthly Budget (₹) *
              </label>
              <input
                type="number"
                name="monthly_budget"
                min="0"
                step="0.01"
                required
                placeholder="Example: 50000"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <p className="text-sm text-slate-500">
              New branches will be created as Active. Region assignment is
              intentionally left out for now.
            </p>

            <div className="flex flex-wrap gap-3 pt-3">
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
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
