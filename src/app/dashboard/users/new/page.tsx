import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOwner } from "@/lib/owner-auth";
import { validatePassword } from "@/lib/password-validation";

async function createUser(formData: FormData) {
  "use server";

  await requireOwner();

  const fullName = String(
    formData.get("full_name") || ""
  ).trim();

  const email = String(
    formData.get("email") || ""
  ).trim().toLowerCase();

  const password = String(
    formData.get("password") || ""
  );

  const confirmPassword = String(
    formData.get("confirm_password") || ""
  );

  const branchCode = String(
    formData.get("branch_code") || ""
  ).trim();

  function fail(message: string): never {
    redirect(
      `/dashboard/users/new?error=${encodeURIComponent(message)}`
    );
  }

  if (!fullName || fullName.length > 150) {
    fail("Please enter a valid full name.");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email) || email.length > 254) {
    fail("Please enter a valid email address.");
  }

  if (!branchCode) {
    fail("Please select a branch.");
  }

  const passwordError = validatePassword(
    password,
    confirmPassword
  );

  if (passwordError) {
    fail(passwordError);
  }

  const admin = createAdminClient();

  const { data: branch, error: branchError } =
    await admin
      .from("locations")
      .select("branch_code, active")
      .eq("branch_code", branchCode)
      .maybeSingle();

  if (branchError || !branch || !branch.active) {
    fail("Please select a valid active branch.");
  }

  const { data: existing, error: existingError } =
    await admin
      .from("profiles")
      .select("id")
      .eq("branch_code", branchCode)
      .maybeSingle();

  if (existingError) {
    fail("Unable to verify branch availability.");
  }

  if (existing) {
    fail("This branch already has a user account.");
  }

  const { data: existingEmail, error: emailError } =
    await admin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .limit(1)
      .maybeSingle();

  if (emailError) {
    fail("Unable to verify email availability.");
  }

  if (existingEmail) {
    fail("This email address is already registered.");
  }

  const { data: authData, error: authError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (authError || !authData.user) {
    fail("Unable to create login account. Check the email and password requirements.");
  }

  const newUserId = authData.user.id;

  const { error: profileError } = await admin
    .from("profiles")
    .insert({
      id: newUserId,
      full_name: fullName,
      email,
      role: "purchase_manager",
      branch_code: branchCode,
      region_code: null,
      is_active: true,
    });

  if (profileError) {
    const { error: cleanupError } =
      await admin.auth.admin.deleteUser(newUserId);

    if (cleanupError) {
      fail("Account setup failed. Administrator cleanup is required in Supabase.");
    }

    fail("Unable to assign the user to this branch.");
  }

  revalidatePath("/dashboard/users");

  redirect("/dashboard/users");
}

async function CreateUserContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase } = await requireOwner();

  const { error } = await searchParams;

  const { data: branches, error: branchError } =
    await supabase
      .from("locations")
      .select("branch_code, branch_name")
      .eq("active", true)
      .order("branch_name");

  const { data: users, error: usersError } =
    await supabase
      .from("profiles")
      .select("branch_code");

  const assignedBranches = new Set(
    (users || [])
      .map((u) => u.branch_code)
      .filter(Boolean)
  );

  const availableBranches = (branches || []).filter(
    (branch) => !assignedBranches.has(branch.branch_code)
  );

  const loadFailed = Boolean(branchError || usersError);

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-950 placeholder:text-slate-600";

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-3xl">

        <Link
          href="/dashboard/users"
          className="font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to User Management
        </Link>

        <div className="mt-6 rounded-2xl bg-white p-8 shadow-sm">

          <h1 className="text-3xl font-bold text-slate-900">
            Create New User
          </h1>

          <p className="mt-2 text-slate-600">
            Create a purchase manager login for an office.
          </p>

          {error && (
            <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
              {error}
            </div>
          )}

          {loadFailed && (
            <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
              Unable to load branch information.
            </div>
          )}

          {!loadFailed && availableBranches.length === 0 && (
            <div className="mt-5 rounded-lg bg-yellow-100 p-4 text-yellow-800">
              No available branches. Add a new branch first.
            </div>
          )}

          <form action={createUser} className="mt-8 space-y-6">

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Full Name
              </label>

              <input
                name="full_name"
                placeholder="Enter purchase manager name"
                maxLength={150}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                placeholder="Enter office email address"
                maxLength={254}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Password
              </label>

              <input
                type="password"
                name="password"
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Enter a strong password"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Confirm Password
              </label>

              <input
                type="password"
                name="confirm_password"
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Re-enter the password"
                required
                className={inputClass}
              />
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">

              <h3 className="font-bold text-blue-950">
                Password Requirements
              </h3>

              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-blue-900">
                <li>Minimum 12 characters</li>
                <li>At least one uppercase letter</li>
                <li>At least one lowercase letter</li>
                <li>At least one number</li>
                <li>At least one special character</li>
                <li>Both passwords must match</li>
                <li>Maximum 72 UTF-8 bytes</li>
              </ul>

            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Role
              </label>

              <input
                value="Purchase Manager"
                readOnly
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-700"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-900">
                Assign Branch
              </label>

              <select
                name="branch_code"
                defaultValue=""
                required
                className={inputClass}
              >

                <option value="" disabled>
                  Select an available branch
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

              <p className="mt-2 text-sm text-slate-600">
                Only active branches without an existing user are shown.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">

              <button
                type="submit"
                disabled={
                  loadFailed || availableBranches.length === 0
                }
                className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                Create User
              </button>

              <Link
                href="/dashboard/users"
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

export default function CreateUserPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-slate-700">
          Loading user creation form...
        </div>
      }
    >
      <CreateUserContent searchParams={searchParams} />
    </Suspense>
  );
}