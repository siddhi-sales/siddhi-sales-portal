import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function logout() {
  "use server";

  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    throw new Error(
      "Unable to log out. Please try again."
    );
  }

  redirect("/");
}

export default function OfficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 font-semibold text-slate-900">
          Loading Siddhi Sales...
        </div>
      }
    >
      <OfficeLayoutContent>
        {children}
      </OfficeLayoutContent>
    </Suspense>
  );
}

async function OfficeLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("role, is_active, branch_code")
      .eq("id", user.id)
      .single();

  if (profileError || !profile) {
    redirect("/");
  }

  if (profile.is_active !== true) {
    redirect("/");
  }

  if (profile.role === "owner") {
    redirect("/dashboard");
  }

  if (
    profile.role !== "purchase_manager" ||
    !profile.branch_code
  ) {
    redirect("/");
  }

  const { data: branch, error: branchError } =
    await supabase
      .from("locations")
      .select("id, active")
      .eq("branch_code", profile.branch_code)
      .single();

  if (
    branchError ||
    !branch ||
    branch.active !== true
  ) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-100">

      {/* Shared Office Navigation */}

      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-10">

          <Link
            href="/office"
            className="flex items-center gap-3"
          >

            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-lg font-bold text-white">
              SS
            </div>

            <div>

              <p className="text-lg font-bold text-slate-950">
                Siddhi Sales
              </p>

              <p className="text-xs font-medium text-slate-600">
                Procurement Portal
              </p>

            </div>

          </Link>

          <div className="flex items-center gap-4">

            <div className="hidden text-right sm:block">

              <p className="text-sm font-bold text-slate-900">
                Purchase Manager
              </p>

              <p className="text-xs font-medium text-slate-600">
                Branch: {profile.branch_code}
              </p>

            </div>

            <form action={logout}>

              <button
                type="submit"
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
              >

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 17l5-5-5-5" />
                  <path d="M15 12H3" />
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                </svg>

                Logout

              </button>

            </form>

          </div>

        </div>

      </nav>

      {children}

    </div>
  );
}