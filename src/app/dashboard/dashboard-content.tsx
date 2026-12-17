
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const sections = [
  { name: "Products", description: "Manage stationery catalogue and prices", icon: "📦" },
  { name: "Branches", description: "Manage branches and locations", icon: "🏢" },
  { name: "Orders", description: "View and manage customer orders", icon: "🛒" },
  { name: "Budgets", description: "Control regional and branch budgets", icon: "💰" },
  { name: "Users", description: "Manage admins and purchase managers", icon: "👥" },
  { name: "Reports", description: "View sales and order reports", icon: "📊" },
];

export default async function DashboardContent() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "owner") {
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="flex items-center justify-between bg-slate-950 px-8 py-5 text-white">
        <div>
          <h1 className="text-2xl font-bold">Siddhi Sales</h1>
          <p className="text-sm text-slate-300">Procurement Management Portal</p>
        </div>
        <span className="rounded-full bg-green-700 px-4 py-2 text-sm">
          Administrator
        </span>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <h2 className="text-3xl font-bold">Welcome, {profile.full_name}</h2>
        <p className="mt-2 text-slate-600">
          Manage your stationery procurement operations from here.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <div key={section.name} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-3xl">{section.icon}</div>
              <h3 className="mt-4 text-xl font-semibold">{section.name}</h3>
              <p className="mt-2 text-sm text-slate-500">{section.description}</p>
              <p className="mt-5 text-sm font-medium text-blue-700">Coming soon</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
