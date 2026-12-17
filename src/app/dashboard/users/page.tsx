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
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    profile?.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const { data: users, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, branch_code, created_at, is_active"
    )
    .order("created_at", { ascending: true });

  const { data: branches, error: branchError } =
    await supabase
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

  const activeUsers = allUsers.filter(
    (u) => u.is_active === true
  ).length;

  const inactiveUsers = allUsers.filter(
    (u) => u.is_active === false
  ).length;

  const statistics = [
    {
      label: "Total Users",
      value: totalUsers,
      color: "text-slate-900",
    },
    {
      label: "Owners",
      value: totalOwners,
      color: "text-blue-700",
    },
    {
      label: "Purchase Managers",
      value: totalManagers,
      color: "text-blue-700",
    },
    {
      label: "Active Users",
      value: activeUsers,
      color: "text-green-700",
    },
    {
      label: "Inactive Users",
      value: inactiveUsers,
      color: "text-red-700",
    },
  ];

  const filteredUsers = allUsers.filter((u) => {
    const branchName =
      branchMap.get(u.branch_code) || "";

    return [
      u.full_name,
      u.email,
      u.branch_code,
      u.role,
      branchName,
      u.is_active ? "Active" : "Inactive",
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(search)
    );
  });

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900 md:p-10">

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
              User Management
            </h1>

            <p className="mt-2 text-slate-600">
              Manage login accounts, assigned branches and account access.
            </p>
          </div>

          <Link
            href="/dashboard/users/new"
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
          >
            + Create New User
          </Link>

        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

          {statistics.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <p className="font-medium text-slate-600">
                {stat.label}
              </p>

              <p
                className={`mt-2 text-3xl font-bold ${stat.color}`}
              >
                {error ? "Unavailable" : stat.value}
              </p>
            </div>
          ))}

        </div>

        <form
          action="/dashboard/users"
          method="get"
          className="mt-8 flex flex-wrap gap-3"
        >

          <input
            type="text"
            name="q"
            defaultValue={q || ""}
            placeholder="Search name, email, branch or status..."
            className="min-w-60 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-500"
          />

          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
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
                  <th className="px-5 py-4">
                    Full Name
                  </th>

                  <th className="px-5 py-4">
                    Email Address
                  </th>

                  <th className="px-5 py-4">
                    Role
                  </th>

                  <th className="px-5 py-4">
                    Branch Code
                  </th>

                  <th className="px-5 py-4">
                    Assigned Office
                  </th>

                  <th className="px-5 py-4">
                    Account Status
                  </th>

                  <th className="px-5 py-4">
                    Actions
                  </th>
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
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          u.role === "owner"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-700"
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
                      {u.role === "owner"
                        ? "All Branches"
                        : u.branch_code || "Not Assigned"}
                    </td>

                    <td className="px-5 py-4">
                      {u.role === "owner"
                        ? "All Branches"
                        : branchMap.get(u.branch_code) ||
                          "Not Assigned"}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${
                          u.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {u.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>

                    </td>

                    <td className="px-5 py-4">

                      {u.role === "owner" ? (

                        <span className="font-medium text-slate-500">
                          Protected
                        </span>

                      ) : u.role === "purchase_manager" ? (

                        <Link
                          href={`/dashboard/users/${u.id}/manage`}
                          className="inline-block whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                        >
                          Manage User
                        </Link>

                      ) : (

                        <span className="text-slate-500">
                          Not configured
                        </span>

                      )}

                    </td>

                  </tr>

                ))}

                {!filteredUsers.length && !error && (
                  <tr>
                    <td
                      colSpan={7}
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

        {!error && (
          <p className="mt-4 text-sm text-slate-500">
            Showing {filteredUsers.length} of {totalUsers} users.
          </p>
        )}

      </div>

    </main>
  );
}