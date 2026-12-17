import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

const permissions = [
  {
    key: "can_view_branch",
    label: "View Branch Details",
  },
  {
    key: "can_view_order_history",
    label: "View Order History",
  },
  {
    key: "can_view_budget",
    label: "View Allocated Budget",
  },
  {
    key: "can_view_budget_utilisation",
    label: "View Budget Utilisation",
  },
  {
    key: "can_manage_budget",
    label: "Change Allocated Budget",
  },
] as const;

type Authority = {
  id: string;
  location_id: string;
  is_active: boolean;
  can_view_branch: boolean;
  can_view_order_history: boolean;
  can_view_budget: boolean;
  can_view_budget_utilisation: boolean;
  can_manage_budget: boolean;
};

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

async function requireOwner() {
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

  return supabase;
}

async function saveAuthority(formData: FormData) {
  "use server";

  const supabase = await requireOwner();

  const userId = String(formData.get("user_id") || "");
  const locationId = String(
    formData.get("location_id") || ""
  );

  if (!validId(userId)) {
    redirect("/dashboard/users");
  }

  const page =
    `/dashboard/users/${userId}/authority`;

  if (!validId(locationId)) {
    redirect(`${page}?error=Please+select+a+branch`);
  }

  const revoke =
    formData.get("operation") === "revoke";

  const viewBranch =
    !revoke && formData.get("can_view_branch") === "yes";

  const viewHistory =
    !revoke && formData.get("can_view_order_history") === "yes";

  const viewBudget =
    !revoke && formData.get("can_view_budget") === "yes";

  const viewUtilisation =
    !revoke && formData.get("can_view_budget_utilisation") === "yes";

  const manageBudget =
    !revoke && formData.get("can_manage_budget") === "yes";

  if (
    !revoke &&
    !viewBranch &&
    !viewHistory &&
    !viewBudget &&
    !viewUtilisation &&
    !manageBudget
  ) {
    redirect(
      `${page}?error=Select+at+least+one+permission`
    );
  }

  const { error } = await supabase.rpc(
    "set_branch_authority",
    {
      p_user_id: userId,
      p_location_id: locationId,
      p_can_view_branch: viewBranch,
      p_can_view_order_history: viewHistory,
      p_can_view_budget: viewBudget,
      p_can_view_budget_utilisation: viewUtilisation,
      p_can_manage_budget: manageBudget,
      p_can_change_order_status: false,
      p_is_active: !revoke,
    }
  );

  if (error) {
    redirect(
      `${page}?error=${encodeURIComponent(error.message)}`
    );
  }

  revalidatePath(page);
  revalidatePath("/office");

  redirect(
    `${page}?success=${revoke ? "revoked" : "saved"}`
  );
}

function PermissionFields({
  authority,
}: {
  authority?: Authority;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {permissions.map((permission) => (
        <label
          key={permission.key}
          className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-300 bg-slate-50 p-4 font-medium text-slate-900"
        >
          <input
            type="checkbox"
            name={permission.key}
            value="yes"
            defaultChecked={
              authority?.[permission.key] ?? false
            }
            className="h-5 w-5 accent-blue-700"
          />

          {permission.label}
        </label>
      ))}
    </div>
  );
}

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

export default function AuthorityPage(props: PageProps) {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <AuthorityContent {...props} />
    </Suspense>
  );
}

async function AuthorityContent({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const messages = await searchParams;

  const supabase = await requireOwner();

  if (!validId(id)) notFound();

  const { data: account, error: accountError } =
    await supabase
      .from("profiles")
      .select(
        "id, full_name, email, role, branch_code, is_active"
      )
      .eq("id", id)
      .single();

  if (accountError || !account) notFound();

  if (account.role !== "purchase_manager") {
    redirect("/dashboard/users");
  }

  const { data: branches, error: branchError } =
    await supabase
      .from("locations")
      .select("id, branch_code, branch_name, active")
      .order("branch_code");

  const {
    data: authorityData,
    error: authorityError,
  } = await supabase
    .from("branch_authority")
    .select(
      "id, location_id, is_active, can_view_branch, can_view_order_history, can_view_budget, can_view_budget_utilisation, can_manage_budget"
    )
    .eq("user_id", id);

  const authorities =
    (authorityData || []) as Authority[];

  const activeAuthorities = authorities.filter(
    (authority) => authority.is_active
  );

  const assignedIds = new Set(
    activeAuthorities.map(
      (authority) => authority.location_id
    )
  );

  const availableBranches = (branches || []).filter(
    (branch) =>
      branch.active === true &&
      branch.branch_code !== account.branch_code &&
      !assignedIds.has(branch.id)
  );

  const branchMap = new Map(
    (branches || []).map(
      (branch) => [branch.id, branch]
    )
  );

  const homeBranch = (branches || []).find(
    (branch) =>
      branch.branch_code === account.branch_code
  );

  const buttonClass =
    "rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-40";

  const dataError = branchError || authorityError;

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto max-w-5xl">

        <Link
          href={`/dashboard/users/${id}/manage`}
          className="font-semibold text-blue-700"
        >
          &larr; Back to Manage User
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold">
            Branch Authority Management
          </h1>

          <p className="mt-2 text-slate-600">
            Grant additional branch access without
            changing the primary branch.
          </p>

          <div className="mt-6 grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-5 md:grid-cols-2">

            <div>
              <p className="text-sm text-slate-600">
                Purchase Manager
              </p>

              <p className="font-bold">
                {account.full_name}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-600">
                Email Address
              </p>

              <p className="break-all font-bold">
                {account.email || "Not available"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-600">
                Primary Branch
              </p>

              <p className="font-bold">
                {homeBranch
                  ? `${homeBranch.branch_code} - ${homeBranch.branch_name}`
                  : account.branch_code || "Not assigned"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-600">
                Account Status
              </p>

              <p className="font-bold">
                {account.is_active
                  ? "Active"
                  : "Inactive"}
              </p>
            </div>

          </div>

          {messages.success && (
            <div className="mt-5 rounded-lg border border-green-300 bg-green-50 p-4 font-semibold text-green-800">

              {messages.success === "revoked"
                ? "Branch authority revoked successfully."
                : "Branch authority saved successfully."}

            </div>
          )}

          {messages.error && (
            <div className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 font-semibold text-red-800">
              {messages.error}
            </div>
          )}

          {!account.is_active && (
            <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
              This account is inactive. Activate the
              account before modifying its authority.
            </div>
          )}

          {dataError ? (
            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">
              Unable to load branch authority data.
              Please check your database permissions.
            </div>
          ) : (
            <>

              <section className="mt-8 border-t border-slate-200 pt-6">

                <h2 className="text-xl font-bold">
                  Assign Additional Branch
                </h2>

                <form
                  action={saveAuthority}
                  className="mt-5 space-y-5"
                >

                  <input
                    type="hidden"
                    name="user_id"
                    value={id}
                  />

                  <label className="block font-semibold">
                    Select Branch

                    <select
                      name="location_id"
                      required
                      defaultValue=""
                      disabled={
                        !account.is_active ||
                        availableBranches.length === 0
                      }
                      className="mt-2 w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-900"
                    >

                      <option value="">
                        Select an additional branch
                      </option>

                      {availableBranches.map((branch) => (
                        <option
                          key={branch.id}
                          value={branch.id}
                        >
                          {branch.branch_code} - {branch.branch_name}
                        </option>
                      ))}

                    </select>
                  </label>

                  <h3 className="font-bold">
                    Grant Permissions
                  </h3>

                  <PermissionFields />

                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                    Additional branch authority does not
                    permit order placement, repeat orders,
                    order cancellation or order status
                    modification.
                  </div>

                  <button
                    type="submit"
                    name="operation"
                    value="save"
                    disabled={
                      !account.is_active ||
                      availableBranches.length === 0
                    }
                    className={buttonClass}
                  >
                    Save Branch Authority
                  </button>

                </form>

              </section>

              <section className="mt-10 border-t border-slate-200 pt-6">

                <h2 className="text-xl font-bold">
                  Currently Assigned Branches
                  {" "}({activeAuthorities.length})
                </h2>

                {activeAuthorities.length === 0 && (
                  <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-6 text-slate-600">
                    No additional branches assigned.
                  </div>
                )}

                <div className="mt-5 space-y-5">

                  {activeAuthorities.map((authority) => {

                    const branch = branchMap.get(
                      authority.location_id
                    );

                    const permissionCount =
                      permissions.filter(
                        (permission) =>
                          authority[permission.key]
                      ).length;

                    const canEdit =
                      account.is_active &&
                      branch?.active === true &&
                      branch.branch_code !== account.branch_code;

                    return (
                      <div
                        key={authority.id}
                        className="rounded-xl border border-slate-300 p-6"
                      >

                        <div className="flex flex-wrap items-center justify-between gap-3">

                          <div>

                            <h3 className="text-lg font-bold">
                              {branch?.branch_name ||
                                "Unavailable Branch"}
                            </h3>

                            <p className="text-sm text-slate-600">
                              {branch?.branch_code ||
                                authority.location_id}
                              {" | "}
                              {permissionCount} permissions
                            </p>

                          </div>

                          <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold">
                            {canEdit
                              ? "Active Authority"
                              : "Unavailable or suspended"}
                          </span>

                        </div>

                        <form
                          action={saveAuthority}
                          className="mt-5 space-y-5"
                        >

                          <input
                            type="hidden"
                            name="user_id"
                            value={id}
                          />

                          <input
                            type="hidden"
                            name="location_id"
                            value={authority.location_id}
                          />

                          <PermissionFields
                            authority={authority}
                          />

                          <button
                            type="submit"
                            name="operation"
                            value="save"
                            disabled={!canEdit}
                            className={buttonClass}
                          >
                            Update Permissions
                          </button>

                        </form>

                        <form
                          action={saveAuthority}
                          className="mt-5 border-t border-slate-200 pt-5"
                        >

                          <input
                            type="hidden"
                            name="user_id"
                            value={id}
                          />

                          <input
                            type="hidden"
                            name="location_id"
                            value={authority.location_id}
                          />

                          <label className="mb-4 flex items-center gap-3 text-sm font-medium">

                            <input
                              type="checkbox"
                              required
                              className="h-4 w-4"
                            />

                            Confirm removal of this branch authority.

                          </label>

                          <button
                            type="submit"
                            name="operation"
                            value="revoke"
                            disabled={
                              !account.is_active ||
                              branch?.branch_code === account.branch_code
                            }
                            className="rounded-lg bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                          >
                            Revoke Access
                          </button>

                        </form>

                      </div>
                    );
                  })}

                </div>

              </section>

            </>
          )}

        </div>

      </div>
    </main>
  );
}