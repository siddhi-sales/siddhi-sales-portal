import {
  resetUserPassword,
  changeUserStatus,
  changeUserEmail,
} from "./actions";

import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireOwner() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: owner } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (owner?.role !== "owner" || owner.is_active !== true) {
    redirect("/");
  }

  return supabase;
}

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

async function saveUser(formData: FormData) {
  "use server";

  const supabase = await requireOwner();

  const id = String(formData.get("id") || "");
  const fullName = String(
    formData.get("full_name") || ""
  ).trim();

  if (!validId(id)) redirect("/dashboard/users");

  const page = `/dashboard/users/${id}/manage`;

  if (!fullName || fullName.length > 150) {
    redirect(`${page}?error=Invalid+full+name`);
  }

  const { error } = await supabase.rpc(
    "update_purchase_manager_name",
    {
      p_user_id: id,
      p_full_name: fullName,
    }
  );

  if (error) {
    redirect(`${page}?error=Unable+to+save+changes`);
  }

  revalidatePath("/dashboard/users");
  revalidatePath(page);

  redirect(`${page}?success=1`);
}

async function changeBranch(formData: FormData) {
  "use server";

  const supabase = await requireOwner();

  const id = String(formData.get("id") || "");
  const branchCode = String(
    formData.get("branch_code") || ""
  ).trim();

  if (!validId(id)) redirect("/dashboard/users");

  const page = `/dashboard/users/${id}/manage`;

  if (!branchCode) {
    redirect(`${page}?error=Please+select+a+branch`);
  }

  if (formData.get("confirm_branch") !== "yes") {
    redirect(`${page}?error=Please+confirm+branch+reassignment`);
  }

  const { error } = await supabase.rpc(
    "reassign_purchase_manager",
    {
      p_user_id: id,
      p_branch_code: branchCode,
    }
  );

  if (error) {
    redirect(
      `${page}?error=Unable+to+change+branch.+Check+branch+availability.`
    );
  }

  revalidatePath("/dashboard/users");
  revalidatePath(page);

  redirect(`${page}?branch_updated=1`);
}

export default async function ManageUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;

  searchParams: Promise<{
    success?: string;
    password_reset?: string;
    status_updated?: string;
    branch_updated?: string;
    email_updated?: string;
    error?: string;
  }>;
}) {
  const { id } = await params;
  const messages = await searchParams;

  const supabase = await requireOwner();

  if (!validId(id)) notFound();

  const { data: account, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, branch_code, is_active")
    .eq("id", id)
    .single();

  if (error || !account) notFound();

  if (account.role !== "purchase_manager") {
    redirect("/dashboard/users");
  }

  const { data: branches, error: branchError } =
    await supabase
      .from("locations")
      .select("branch_code, branch_name, active")
      .order("branch_code", { ascending: true });

  const { data: assignedUsers, error: assignedError } =
    await supabase
      .from("profiles")
      .select("id, branch_code");

  const occupiedBranches = new Set(
    (assignedUsers || [])
      .filter((u) => u.id !== account.id)
      .map((u) => u.branch_code)
  );

  const currentBranch = (branches || []).find(
    (branch) => branch.branch_code === account.branch_code
  );

  const availableBranches = (branches || []).filter(
    (branch) =>
      branch.active === true &&
      branch.branch_code !== account.branch_code &&
      !occupiedBranches.has(branch.branch_code)
  );

  const branchDataError = branchError || assignedError;

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:border-blue-600";

  const readOnlyClass =
    "w-full rounded-lg border border-slate-300 bg-slate-100 p-3 text-slate-900";

  const buttonClass =
    "rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-40";

  const successClass =
    "mt-5 rounded-lg border border-green-300 bg-green-50 p-4 font-semibold text-green-800";

  const warningClass =
    "rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900";

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">

      <div className="mx-auto max-w-4xl">

        <Link
          href="/dashboard/users"
          className="font-semibold text-blue-700"
        >
          &larr; Back to User Management
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold">
            Manage User
          </h1>

          <p className="mt-2 text-slate-600">
            Manage purchase manager account details.
          </p>

          {messages.success === "1" && (
            <div className={successClass}>
              User details updated successfully.
            </div>
          )}

          {messages.error && (
            <div className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 font-semibold text-red-800">
              {messages.error}
            </div>
          )}

          {/* Basic User Details */}

          <form action={saveUser}>

            <input
              type="hidden"
              name="id"
              value={account.id}
            />

            <div className="mt-8 grid gap-6 md:grid-cols-2">

              <div>
                <label className="mb-2 block font-semibold">
                  Full Name
                </label>

                <input
                  name="full_name"
                  defaultValue={account.full_name || ""}
                  required
                  maxLength={150}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Email Address
                </label>

                <input
                  type="email"
                  value={account.email || ""}
                  readOnly
                  className={readOnlyClass}
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Role
                </label>

                <input
                  value="Purchase Manager"
                  readOnly
                  className={readOnlyClass}
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Assigned Branch
                </label>

                <input
                  value={
                    currentBranch
                      ? `${currentBranch.branch_code} - ${currentBranch.branch_name}`
                      : account.branch_code || "Not Assigned"
                  }
                  readOnly
                  className={readOnlyClass}
                />
              </div>

            </div>

            <div className="mt-8 flex flex-wrap gap-4">

              <button
                type="submit"
                className={buttonClass}
              >
                Save Changes
              </button>

              <Link
                href="/dashboard/users"
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold"
              >
                Cancel
              </Link>

            </div>

          </form>

          {/* Branch Management */}

          <div className="mt-8 border-t border-slate-200 pt-6">

            <h2 className="text-xl font-bold">
              Branch Management
            </h2>

            <p className="mt-2 text-slate-600">
              Transfer this purchase manager to another
              available branch.
            </p>

            {messages.branch_updated === "1" && (
              <div className={successClass}>
                Branch reassigned successfully.
              </div>
            )}

            {branchDataError ? (

              <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-800">
                Unable to load available branches.
              </div>

            ) : (

              <form
                action={changeBranch}
                className="mt-5 space-y-4"
              >

                <input
                  type="hidden"
                  name="id"
                  value={account.id}
                />

                <div>

                  <label className="mb-2 block font-semibold">
                    Select New Branch
                  </label>

                  <select
                    name="branch_code"
                    defaultValue=""
                    required
                    disabled={availableBranches.length === 0}
                    className={inputClass}
                  >

                    <option value="">
                      {availableBranches.length === 0
                        ? "No available branches"
                        : "Select a branch"}
                    </option>

                    {availableBranches.map((branch) => (
                      <option
                        key={branch.branch_code}
                        value={branch.branch_code}
                      >
                        {branch.branch_code} - {branch.branch_name}
                      </option>
                    ))}

                  </select>

                </div>

                <p className="text-sm text-slate-600">
                  Only active branches without an assigned
                  user are available.
                </p>

                <div className={warningClass}>
                  Previous orders and budgets will remain
                  with their original branches. This user
                  will gain access to the newly assigned
                  branch, including its order history.
                </div>

                <label className="flex items-start gap-3 text-sm font-medium">

                  <input
                    type="checkbox"
                    name="confirm_branch"
                    value="yes"
                    required
                    disabled={availableBranches.length === 0}
                    className="mt-1 h-4 w-4"
                  />

                  I confirm that this user should be
                  transferred to the selected branch.

                </label>

                <button
                  type="submit"
                  disabled={availableBranches.length === 0}
                  className={buttonClass}
                >
                  Change Assigned Branch
                </button>

              </form>

            )}

          </div>
           {/* Additional Branch Authority */}

<div className="mt-8 border-t border-slate-200 pt-6">

  <h2 className="text-xl font-bold">
    Branch Authority Management
  </h2>

  <p className="mt-2 text-slate-600">
    Grant this purchase manager permission to
    monitor and manage additional branch budgets
    without changing their primary branch.
  </p>

  <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
    Additional branch access does not allow
    placing orders or changing order statuses
    for other branches.
  </div>

  <div className="mt-5">

    <Link
      href={`/dashboard/users/${account.id}/authority`}
      className="inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
    >
      Manage Branch Authority
    </Link>

  </div>

</div>
          {/* Email Management */}

          <div className="mt-8 border-t border-slate-200 pt-6">

            <h2 className="text-xl font-bold">
              Email Management
            </h2>

            <p className="mt-2 text-slate-600">
              Change the registered login email for this account.
            </p>

            {messages.email_updated === "1" && (
              <div className={successClass}>
                Email address updated successfully.
              </div>
            )}

            <form
              action={changeUserEmail}
              className="mt-5 space-y-4"
            >

              <input
                type="hidden"
                name="id"
                value={account.id}
              />

              <div>

                <label className="mb-2 block font-semibold">
                  Current Email Address
                </label>

                <input
                  type="email"
                  value={account.email || ""}
                  readOnly
                  className={readOnlyClass}
                />

              </div>

              <div>

                <label className="mb-2 block font-semibold">
                  New Email Address
                </label>

                <input
                  type="email"
                  name="new_email"
                  placeholder="Enter new email address"
                  maxLength={254}
                  required
                  className={inputClass}
                />

              </div>

              <div>

                <label className="mb-2 block font-semibold">
                  Confirm New Email Address
                </label>

                <input
                  type="email"
                  name="confirm_email"
                  placeholder="Re-enter new email address"
                  maxLength={254}
                  required
                  className={inputClass}
                />

              </div>

              <div className={warningClass}>
                The user must use the new email address
                for future logins. The existing password
                and branch assignment will remain unchanged.
              </div>

              <label className="flex items-start gap-3 text-sm font-medium">

                <input
                  type="checkbox"
                  name="confirm_email_change"
                  value="yes"
                  required
                  className="mt-1 h-4 w-4"
                />

                I have independently verified ownership
                of the new email address.

              </label>

              <button
                type="submit"
                className={buttonClass}
              >
                Update Email Address
              </button>

            </form>

          </div>

          {/* Password Management */}

          <div className="mt-8 border-t border-slate-200 pt-6">

            <h2 className="text-xl font-bold">
              Password Management
            </h2>

            <p className="mt-2 text-slate-600">
              Reset the password for this account.
            </p>

            {messages.password_reset === "1" && (
              <div className={successClass}>
                Password reset successfully.
              </div>
            )}

            <form
              action={resetUserPassword}
              className="mt-5 space-y-4"
            >

              <input
                type="hidden"
                name="id"
                value={account.id}
              />

              <div>

                <label className="mb-2 block font-semibold">
                  New Password
                </label>

                <input
                  type="password"
                  name="password"
                  placeholder="Enter new password"
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                  className={inputClass}
                />

              </div>

              <div>

                <label className="mb-2 block font-semibold">
                  Confirm New Password
                </label>

                <input
                  type="password"
                  name="confirm_password"
                  placeholder="Re-enter new password"
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                  className={inputClass}
                />

              </div>

              <p className="text-sm text-slate-600">
                Password must contain at least 12 characters.
              </p>

              <button
                type="submit"
                className={buttonClass}
              >
                Reset Password
              </button>

            </form>

          </div>

          {/* Account Access */}

          <div className="mt-8 border-t border-slate-200 pt-6">

            <h2 className="text-xl font-bold">
              Account Access
            </h2>

            <p className="mt-2 text-slate-600">
              Control access to the procurement portal.
            </p>

            {messages.status_updated === "1" && (
              <div className={successClass}>
                Account status updated successfully.
              </div>
            )}

            <div className="mt-5 space-y-5">

              <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-50 p-4">

                <span className="font-semibold">
                  Current Account Status
                </span>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-bold ${
                    account.is_active
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {account.is_active ? "Active" : "Inactive"}
                </span>

              </div>

              <form
                action={changeUserStatus}
                className="flex flex-wrap gap-4"
              >

                <input
                  type="hidden"
                  name="id"
                  value={account.id}
                />

                <button
                  type="submit"
                  name="status"
                  value="active"
                  disabled={account.is_active}
                  className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-40"
                >
                  Activate User
                </button>

                <button
                  type="submit"
                  name="status"
                  value="inactive"
                  disabled={!account.is_active}
                  className="rounded-lg bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                >
                  Deactivate User
                </button>

              </form>

              <p className="text-sm text-slate-600">
                Changing account status does not delete
                previous orders or branch assignments.
              </p>

            </div>

          </div>

        </div>

      </div>

    </main>
  );
}