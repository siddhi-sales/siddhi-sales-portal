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

  async function handleLogin(
    e: React.FormEvent<HTMLFormElement>
  ) {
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
        await supabase.auth.signOut({
          scope: "local",
        });

        setError(
          "Your user profile could not be found. Please contact Siddhi Sales administration."
        );
        return;
      }

      if (profile.is_active !== true) {
        await supabase.auth.signOut({
          scope: "local",
        });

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
        await supabase.auth.signOut({
          scope: "local",
        });

        setError(
          "Regional administrator dashboard is not configured yet."
        );
        return;
      }

      await supabase.auth.signOut({
        scope: "local",
      });

      setError(
        "This account does not have permission to access the portal."
      );
    } catch {
      await supabase.auth.signOut({
        scope: "local",
      });

      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full rounded-xl border border-slate-400 bg-white px-4 py-3.5 text-base font-medium text-slate-950 placeholder:text-slate-500 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-8">

      <div className="w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl md:grid md:grid-cols-2">

        {/* Corporate Branding Section */}

        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-blue-700 p-7 text-white sm:p-12">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10 bg-white/5"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 -left-40 h-[450px] w-[450px] rounded-full border border-white/10 bg-white/5"
          />

          <div className="relative z-10">

            {/* Transparent Siddhi Sales Logo */}

            <div className="flex w-full items-center justify-center bg-transparent">

              <img
                src="/siddhi-sales-transparent.png"
                alt="Siddhi Sales - House Of Stationery"
                className="block h-auto w-full max-w-[460px] object-contain"
              />

            </div>

            <p className="mt-3 text-center text-sm font-bold uppercase tracking-[0.25em] text-white">
              Procurement Portal
            </p>

            <div className="mt-10 sm:mt-16">

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-200">
                Enterprise Procurement
              </p>

              <h1 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
                Smarter purchasing.
                <br />
                Better control.
              </h1>

              <p className="mt-6 text-base font-medium leading-7 text-blue-100">
                A centralized workspace for branch
                stationery orders, budgets and
                procurement management.
              </p>

            </div>

            {/* Portal Features */}

            <div className="mt-10 space-y-4">

              {[
                "Centralized order management",
                "Branch-wise budget monitoring",
                "Role-based account access",
              ].map((feature) => (

                <div
                  key={feature}
                  className="flex items-center gap-3"
                >

                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10">

                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>

                  </div>

                  <span className="text-sm font-medium text-blue-50">
                    {feature}
                  </span>

                </div>

              ))}

            </div>

          </div>

          <div className="relative z-10 mt-12 border-t border-white/20 pt-6">

            <p className="text-sm font-medium text-blue-200">
              Business Procurement Workspace
            </p>

            <p className="mt-2 text-xs text-blue-200">
              Siddhi Sales | House Of Stationery
            </p>

          </div>

        </section>

        {/* Login Section */}

        <section className="bg-white p-7 sm:p-12">

          <div className="mb-10">

            <div className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-800">
              Authorized Access
            </div>

            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950">
              Welcome back
            </h2>

            <p className="mt-3 text-sm font-medium leading-6 text-slate-600">
              Sign in to your procurement account
              to manage orders and branch activities.
            </p>

          </div>

          <form
            onSubmit={handleLogin}
            className="space-y-6"
          >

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
                className={inputStyle}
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
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="name@company.com"
                className={inputStyle}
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
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter your password"
                className={inputStyle}
              />

            </div>

            {error && (

              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
              >
                {error}
              </p>

            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 py-4 text-base font-bold text-white shadow-lg transition hover:from-blue-900 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

          </form>

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">

            <p className="text-center text-xs font-medium leading-5 text-slate-600">
              Authorized users only. Access is
              subject to account permissions.
            </p>

          </div>

          <div className="mt-10 border-t border-slate-200 pt-5 text-center">

            <p className="text-xs font-semibold text-slate-600">
              &copy; Siddhi Sales
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Procurement Portal | Version 1.0
            </p>

          </div>

        </section>

      </div>

    </main>
  );
}