"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError || !data.user) {
        setError(
          loginError?.message ||
          "Login failed. Please try again."
        );
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, is_active")
          .eq("id", data.user.id)
          .single();

      if (profileError || !profile) {
        await supabase.auth.signOut({ scope: "local" });

        setError(
          "Your user profile could not be found. Please contact Siddhi Sales administration."
        );
        return;
      }

      if (profile.is_active !== true) {
        await supabase.auth.signOut({ scope: "local" });

        setError(
          "Your account has been deactivated. Please contact the Siddhi Sales administrator."
        );
        return;
      }

      if (profile.role === "owner") {
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (profile.role === "purchase_manager") {
        router.replace("/office");
        router.refresh();
        return;
      }

      if (profile.role === "regional_admin") {
        await supabase.auth.signOut({ scope: "local" });

        setError(
          "Regional administrator dashboard is not configured yet."
        );
        return;
      }

      await supabase.auth.signOut({ scope: "local" });

      setError(
        "This account does not have permission to access the portal."
      );

    } catch {
      await supabase.auth.signOut({ scope: "local" });

      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-5">

      <div className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-xl md:grid md:grid-cols-2">

        <section className="flex flex-col justify-between bg-slate-950 p-8 text-white sm:p-12">

          <div>

            <div className="flex items-center gap-4">

              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-white">

                <img
                  src="/siddhi-sales-logo.jpeg"
                  alt="Siddhi Sales Logo"
                  className="h-full w-full object-cover object-center"
                />

              </div>

            </div>

            <h1 className="mt-14 text-4xl font-bold leading-tight">
              Smarter purchasing.
              <br />
              Better control.
            </h1>

            <p className="mt-6 font-medium leading-7 text-slate-200">
              A centralized workspace for branch stationery orders,
              budgets and procurement management.
            </p>

          </div>

          <p className="mt-10 border-t border-slate-700 pt-6 text-sm font-medium text-slate-300">
            Secure business procurement workspace
          </p>

        </section>

        <section className="bg-white p-8 sm:p-12">

          <div className="mb-10">

            <h2 className="text-2xl font-extrabold tracking-wide text-slate-950">
              SIDDHI SALES
            </h2>

            <p className="mt-1 text-lg font-bold text-blue-700">
              PROCUREMENT PORTAL
            </p>

            <p className="mt-2 text-sm font-medium text-slate-700">
              Branch and administrator access
            </p>

          </div>

          <h1 className="text-3xl font-bold text-slate-950">
            Welcome back
          </h1>

          <p className="mt-2 text-sm font-medium text-slate-700">
            Sign in to manage your procurement activities.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">

            <div>

              <label
                htmlFor="branch-code"
                className="mb-2 block text-sm font-bold text-slate-900"
              >
                Client / Branch Code
              </label>

              <input
                id="branch-code"
                type="text"
                placeholder="Enter your branch code"
                className="w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-base font-medium text-slate-950 placeholder:font-medium placeholder:text-slate-600 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

            </div>

            <div>

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-bold text-slate-900"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                required
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-base font-medium text-slate-950 placeholder:font-medium placeholder:text-slate-600 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

            </div>

            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-bold text-slate-900"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                required
                value={password}
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-base font-medium text-slate-950 placeholder:font-medium placeholder:text-slate-600 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

            </div>

            {error && (

              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800"
              >
                {error}
              </p>

            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-700 py-3.5 text-base font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

          </form>

          <p className="mt-8 text-center text-xs font-medium text-slate-600">
            Authorized users only. Access is subject to account permissions.
          </p>

          <p className="mt-10 border-t border-slate-200 pt-5 text-center text-xs font-semibold text-slate-600">
            Procurement Portal | Version 1.0
          </p>

        </section>

      </div>

    </main>
  );
}