
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const supabase = await createClient();
  const { q } = await searchParams;
  const search = (q || "").trim().toLowerCase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") redirect("/");

  const { data: users, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, branch_code, created_at"
    )
    .order("created_at", { ascending: true });

  const { data: branches, error: branchError } = await supabase
    .from("locations")
    .select("branch_code, branch_name");

  const branchMap = new Map(
    (branches || []).map((branch) => [
      branch.branch_code,
      branch.branch_name,
    ])
  );

  const allUsers = users || [];

  const totalUsers = allUsers.length;

  const totalOwners = allUsers.filter(
    (u) => u.role === "owner"
  ).length;

  const totalManagers = allUsers.filter(
    (u) => u.role === "purchase_manager"
  ).length;

  const filteredUsers = allUsers.filter((u) => {
    const branchName =
      branchMap.get(u.branch_code) || "";

    return [
      u.full_name,
      u.email,
      u.branch_code,
      u.role,
      branchName,
    ].some((value) =>
      String(value || "").toLowerCase().includes(search)
    );
  });

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard"
          className="font-semibold text-blue-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              User Management
            </h1>

            <p className="mt-2 text-slate-600">
              Manage login accounts and assigned branches.
            </p>
          </div>

          <button
            disabled
            className="cursor-not-allowed rounded-lg bg-slate-400 px-5 py-3 font-semibold text-white"
          >
            + Create New User
          </button>

        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="font-medium text-slate-600">
              Total Users
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalUsers}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="font-medium text-slate-600">
              Owners
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {totalOwners}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="font-medium text-slate-600">
              Purchase Managers
            </p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {totalManagers}
            </p>
          </div>

        </div>

        <form className="mt-8 flex flex-wrap gap-3">

          <input
            type="text"
            name="q"
            defaultValue={q || ""}
            placeholder="Search name, email or branch..."
            className="min-w-60 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-500"
          />

          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white"
          >
            Search
          </button>

          <Link
            href="/dashboard/users"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700"
          >
            Clear
          </Link>

        </form>

        {(error || branchError) && (
          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            {error?.message || branchError?.message}
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow-sm">

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-200 text-slate-800">

                <tr>
                  <th className="px-5 py-4">Full Name</th>
                  <th className="px-5 py-4">Email Address</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Branch Code</th>
                  <th className="px-5 py-4">Assigned Office</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>

              </thead>

              <tbody>

                {filteredUsers.map((u) => (

                  <tr
                    key={u.id}
                    className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                  >

                    <td className="px-5 py-4 font-semibold">
                      {u.full_name}
                    </td>

                    <td className="px-5 py-4">
                      {u.email || "Not configured"}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          u.role === "owner"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {u.role === "owner"
                          ? "Owner"
                          : u.role === "purchase_manager"
                          ? "Purchase Manager"
                          : u.role}
                      </span>

                    </td>

                    <td className="px-5 py-4 font-medium">
                      {u.branch_code || "—"}
                    </td>

                    <td className="px-5 py-4">
                      {u.role === "owner"
                        ? "All Branches"
                        : branchMap.get(u.branch_code) ||
                          "Not Assigned"}
                    </td>

                    <td className="px-5 py-4">

                      {u.role === "owner" ? (

                        <span className="font-medium text-slate-500">
                          Protected
                        </span>

                      ) : (

                        <button
                          disabled
                          className="cursor-not-allowed rounded-lg bg-slate-200 px-4 py-2 font-semibold text-slate-500"
                        >
                          Manage User
                        </button>

                      )}

                    </td>

                  </tr>

                ))}

                {!filteredUsers.length && !error && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No users found.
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
