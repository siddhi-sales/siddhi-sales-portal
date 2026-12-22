
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function OwnerDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const sections = [
    {
      title: "Products",
      description:
        "Add, edit and manage your stationery catalogue and prices.",
      href: "/dashboard/products",
      action: "Manage Products",
    },
    {
      title: "Orders",
      description:
        "View orders submitted by all your offices.",
      href: "/dashboard/orders",
      action: "View All Orders",
    },
    {
      title: "Branches",
      description:
        "Add and manage office locations, branch codes and budgets.",
      href: "/dashboard/branches",
      action: "Manage Branches",
    },
    {
      title: "Budgets",
      description:
        "Set and monitor monthly budgets for individual offices.",
      href: "/dashboard/budgets",
      action: "Manage Budgets",
    },
    {
      title: "Users",
      description:
        "Create and manage purchase manager accounts and assigned offices.",
      href: "/dashboard/users",
      action: "Manage Users",
    },
    {
      title: "State Management",
      description:
        "Assign state managers and manage order approval email addresses.",
      href: "/dashboard/states",
      action: "Manage States",
    },
  ];

  const upcoming = [
    {
      title: "Reports",
      description:
        "View business reports, spending summaries and procurement analytics.",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <header className="rounded-xl bg-slate-950 p-7 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Owner Dashboard
          </h1>

          <p className="mt-2 text-slate-300">
            Welcome, {profile.full_name}
          </p>

        </header>

        <section className="mt-8">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Management
          </h2>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

            {sections.map((section) => (
              <Link
                key={section.title}
                href={section.href}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-500 hover:shadow-md"
              >

                <h3 className="text-xl font-bold text-slate-900">
                  {section.title}
                </h3>

                <p className="mt-3 text-slate-600">
                  {section.description}
                </p>

                <p className="mt-5 font-semibold text-blue-700">
                  {section.action} &rarr;
                </p>

              </Link>
            ))}

          </div>

        </section>

        <section className="mt-10">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Other Management Tools
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {upcoming.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >

                <h3 className="font-bold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600">
                  {item.description}
                </p>

                <p className="mt-4 text-sm text-slate-400">
                  Coming Soon
                </p>

              </div>
            ))}

          </div>

        </section>

      </div>
    </main>
  );
}
