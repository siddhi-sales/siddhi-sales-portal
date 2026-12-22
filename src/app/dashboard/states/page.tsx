
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateStateManager } from "./actions";

type StateManager = {
  id: string;
  region_code: string;
  region_name: string;
  manager_name: string | null;
  manager_email: string | null;
  is_active: boolean;
};

type PageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

async function StatesContent({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.role !== "owner" ||
    !profile.is_active
  ) {
    redirect("/");
  }

  const { data, error } = await supabase.rpc(
    "get_state_managers"
  );

  const states = (data || []) as StateManager[];

  const assigned = states.filter(
    (state) =>
      state.manager_name && state.manager_email
  ).length;

  const inputClass =
    "w-full rounded-lg border border-slate-300 " +
    "bg-white px-4 py-3 text-slate-900 " +
    "placeholder:text-slate-500 outline-none " +
    "focus:border-blue-600";

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-8">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/dashboard"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          &larr; Back to Dashboard
        </Link>

        <div className="mb-8 mt-5">
          <h1 className="text-3xl font-bold text-slate-900">
            State Management
          </h1>

          <p className="mt-2 text-slate-600">
            Manage state-wise order approval authorities.
          </p>
        </div>

        {params.success === "1" && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
            State manager updated successfully.
          </div>
        )}

        {params.error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            Unable to save manager details.
            Please check the information and try again.
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            Unable to load state information.
          </div>
        )}

        {!error && (
          <>
            <div className="mb-8 grid gap-5 md:grid-cols-3">

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-600">
                  Total States
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {states.length}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-600">
                  Managers Assigned
                </p>
                <p className="mt-2 text-3xl font-bold text-green-700">
                  {assigned}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-600">
                  Pending Assignments
                </p>
                <p className="mt-2 text-3xl font-bold text-amber-600">
                  {states.length - assigned}
                </p>
              </div>

            </div>

            <div className="grid gap-6 lg:grid-cols-3">

              {states.map((state) => (
                <div
                  key={state.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {state.region_name}
                      </h2>

                      <p className="mt-1 text-sm text-slate-500">
                        State Code: {state.region_code}
                      </p>
                    </div>

                    <span
                      className={
                        state.is_active
                          ? "rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800"
                          : "rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800"
                      }
                    >
                      {state.is_active
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </div>

                  <form
                    action={updateStateManager}
                    className="mt-6 space-y-5"
                  >
                    <input
                      type="hidden"
                      name="region_id"
                      value={state.id}
                    />

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-800">
                        State Manager Name
                      </label>

                      <input
                        name="manager_name"
                        defaultValue={
                          state.manager_name || ""
                        }
                        placeholder="Enter manager name"
                        className={inputClass}
                        minLength={2}
                        maxLength={150}
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-800">
                        Approval Email Address
                      </label>

                      <input
                        type="email"
                        name="manager_email"
                        defaultValue={
                          state.manager_email || ""
                        }
                        placeholder="manager@company.com"
                        className={inputClass}
                        maxLength={254}
                        required
                      />
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                      {state.manager_email
                        ? "Manager contact assigned"
                        : "No manager assigned yet"}
                    </div>

                    <button
                      type="submit"
                      disabled={!state.is_active}
                      className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                    >
                      Save State Manager
                    </button>

                  </form>

                </div>
              ))}

            </div>
          </>
        )}

      </div>
    </main>
  );
}

export default function StatesPage(
  props: PageProps
) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-slate-600">
          Loading state management...
        </div>
      }
    >
      <StatesContent {...props} />
    </Suspense>
  );
}
