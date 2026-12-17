"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function BudgetFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );

  const [status, setStatus] = useState(
    searchParams.get("status") || "all"
  );

  const [sort, setSort] = useState(
    searchParams.get("sort") || "name"
  );

  function applyFilters(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const params = new URLSearchParams();

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (status !== "all") {
      params.set("status", status);
    }

    if (sort !== "name") {
      params.set("sort", sort);
    }

    const query = params.toString();

    router.push(
      query
        ? `/dashboard/budgets?${query}`
        : "/dashboard/budgets"
    );
  }

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setSort("name");

    router.push("/dashboard/budgets");
  }

  return (
    <form
      onSubmit={applyFilters}
      className="mt-8 rounded-xl bg-white p-6 shadow-sm"
    >
      <h2 className="mb-5 text-xl font-bold text-slate-900">
        Search and Filter Budgets
      </h2>

      <div className="grid gap-4 md:grid-cols-3">

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Search Branch
          </label>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Branch name or branch code"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 placeholder:text-slate-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Budget Status
          </label>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900"
          >
            <option value="all">All Branches</option>
            <option value="active">Active Branches</option>
            <option value="inactive">Inactive Branches</option>
            <option value="within">Within Budget</option>
            <option value="warning">Approaching Limit</option>
            <option value="exhausted">Budget Exhausted</option>
            <option value="over">Over Budget</option>
            <option value="unconfigured">Not Configured</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Sort By
          </label>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900"
          >
            <option value="name">Branch Name</option>
            <option value="code">Branch Code</option>
            <option value="budget">Highest Budget</option>
            <option value="used">Highest Expenditure</option>
            <option value="remaining">Lowest Remaining Budget</option>
            <option value="utilisation">Highest Utilisation</option>
            <option value="orders">Highest Order Count</option>
          </select>
        </div>

      </div>

      <div className="mt-5 flex flex-wrap gap-3">

        <button
          type="submit"
          className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
        >
          Apply Filters
        </button>

        <button
          type="button"
          onClick={clearFilters}
          className="rounded-lg bg-slate-200 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-300"
        >
          Clear Filters
        </button>

      </div>

    </form>
  );
}