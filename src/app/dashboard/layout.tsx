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
    throw new Error("Unable to log out. Please try again.");
  }

  redirect("/");
}

async function DashboardLayoutContent({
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
      .select("full_name, role, is_active")
      .eq("id", user.id)
      .single();

  if (
    profileError ||
    !profile ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  if (profile.role === "purchase_manager") {
    redirect("/office");
  }

  if (profile.role !== "owner") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-100">

      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">

          <Link
            href="/dashboard"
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

          <div className="flex items-center gap-5">

            <Link
              href="/dashboard"
              className="text-sm font-semibold text-slate-700 hover:text-blue-700"
            >
              Dashboard
            </Link>

            <div className="hidden text-right sm:block">

              <p className="text-sm font-bold text-slate-900">
                {profile.full_name}
              </p>

              <p className="text-xs text-slate-600">
                Owner Administrator
              </p>

            </div>

            <form action={logout}>

              <button
                type="submit"
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
              >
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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="font-semibold text-slate-700">
            Verifying secure access...
          </p>
        </div>
      }
    >
      <DashboardLayoutContent>
        {children}
      </DashboardLayoutContent>
    </Suspense>
  );
}