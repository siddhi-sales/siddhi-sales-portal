"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import BudgetSummary, {
  type BranchBudget,
} from "../budget-summary";

type Product = {
  id: string;
  sku: string;
  product_name: string;
  category: string | null;
  brand_name: string | null;
  unit: string;
  unit_price: number;
};

type OrderFormProps = {
  initialBudget: BranchBudget | null;
  initialQuantities?: Record<string, number>;
};
function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function OrderForm({
  initialBudget,
  initialQuantities = {},
}: OrderFormProps) {
  const [products, setProducts] = useState<Product[]>([]);
 const [quantities, setQuantities] = useState<Record<string, number>>(
  initialQuantities
);
  const [budget, setBudget] = useState<BranchBudget | null>(initialBudget);
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submitLock = useRef(false);

  useEffect(() => {
    async function loadProducts() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("products")
          .select(
            "id, sku, product_name, category, brand_name, unit, unit_price"
          )
          .eq("is_active", true)
          .order("product_name");

        if (error) {
          setError("Unable to load products.");
        } else {
          setProducts((data || []) as Product[]);
        }
      } catch {
        setError("Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  async function refreshBudget() {
    setRefreshing(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.rpc(
        "get_my_branch_budget"
      );

      if (error || !data) {
        setBudget(null);
        return null;
      }

      const updatedBudget = data as BranchBudget;

      setBudget(updatedBudget);

      return updatedBudget;
    } catch {
      setBudget(null);
      return null;
    } finally {
      setRefreshing(false);
    }
  }

  function updateQuantity(id: string, value: string) {
    const parsed = Number(value);

    const quantity = Number.isFinite(parsed)
      ? Math.min(
          2147483647,
          Math.max(0, Math.floor(parsed))
        )
      : 0;

    setQuantities((previous) => ({
      ...previous,
      [id]: quantity,
    }));

    setError("");
    setSuccess("");
  }

  const selectedProducts = products.filter(
    (product) => (quantities[product.id] || 0) > 0
  );

  const total = selectedProducts.reduce(
    (sum, product) =>
      sum +
      Number(product.unit_price) * quantities[product.id],
    0
  );

  const remainingBudget = budget
    ? Number(budget.remaining_budget)
    : 0;

  const validTotal =
    Number.isFinite(total) &&
    total >= 0 &&
    selectedProducts.every(
      (product) =>
        Number.isFinite(Number(product.unit_price)) &&
        Number(product.unit_price) >= 0
    );

  const exceedsBudget =
    budget !== null &&
    Math.round(total * 100) >
      Math.round(remainingBudget * 100);

  const budgetAfterOrder = remainingBudget - total;

  const canSubmit =
    !loading &&
    !submitting &&
    !refreshing &&
    budget !== null &&
    remainingBudget > 0 &&
    selectedProducts.length > 0 &&
    validTotal &&
    !exceedsBudget;

  async function submitOrder() {
    if (submitLock.current || !canSubmit) {
      return;
    }

    setError("");
    setSuccess("");

    submitLock.current = true;
    setSubmitting(true);

    try {
      const latestBudget = await refreshBudget();

      if (!latestBudget) {
        setError("Unable to verify your available budget.");
        return;
      }

      if (
        Math.round(total * 100) >
          Math.round(
            Number(latestBudget.remaining_budget) * 100
          ) ||
        Number(latestBudget.remaining_budget) <= 0
      ) {
        setError(
          "This order exceeds your available monthly budget."
        );
        return;
      }

      const supabase = createClient();

      const items = selectedProducts.map((product) => ({
        product_id: product.id,
        quantity: quantities[product.id],
      }));

      const { data, error: submitError } =
        await supabase.rpc("submit_branch_order", {
          p_items: items,
          p_remarks: remarks,
        });

      if (submitError) {
        setError(submitError.message);
        await refreshBudget();
        return;
      }

      if (!data?.success) {
        setError(
          "Order could not be confirmed. Check Order History before trying again."
        );
        await refreshBudget();
        return;
      }

      setSuccess(
        `Order submitted successfully! Order Number: ${
          data.order_number
        }. Total: ${money(Number(data.total_amount))}`
      );

      setQuantities({});
      setRemarks("");

      await refreshBudget();
    } catch {
      setError(
        "Unable to confirm the order. Check Order History before submitting again."
      );

      await refreshBudget();
    } finally {
      setSubmitting(false);
      submitLock.current = false;
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/office"
          className="mb-6 inline-block font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Office Dashboard
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">
          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Place an Order
          </h1>

          <p className="mt-2 text-slate-300">
            Select products and enter the required quantities.
          </p>
        </header>

        {budget ? (
          <BudgetSummary budget={budget} />
        ) : (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
            <h2 className="text-xl font-bold text-red-900">
              Budget Information Unavailable
            </h2>

            <p className="mt-2 text-red-800">
              Orders cannot be submitted until your
              available budget has been verified.
            </p>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => refreshBudget()}
            disabled={refreshing || submitting}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            {refreshing
              ? "Refreshing Budget..."
              : "Refresh Budget"}
          </button>
        </div>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Available Products
          </h2>

          {loading ? (
            <p className="text-slate-600">
              Loading products...
            </p>
          ) : products.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-5 text-slate-600">
              No active products are currently available.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Brand</th>
                    <th className="p-4">Unit</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Quantity</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-slate-200 text-slate-800"
                    >
                      <td className="p-4">
                        <p className="font-semibold">
                          {product.product_name}
                        </p>

                        <p className="text-xs text-slate-500">
                          SKU: {product.sku}
                        </p>
                      </td>

                      <td className="p-4">
                        {product.brand_name || "-"}
                      </td>

                      <td className="p-4">
                        {product.unit}
                      </td>

                      <td className="p-4 font-semibold">
                        {money(Number(product.unit_price))}
                      </td>

                      <td className="p-4">
                        <input
                          type="number"
                          min="0"
                          max="2147483647"
                          step="1"
                          disabled={submitting}
                          aria-label={`Quantity for ${product.product_name}`}
                          value={quantities[product.id] || ""}
                          onChange={(e) =>
                            updateQuantity(
                              product.id,
                              e.target.value
                            )
                          }
                          placeholder="0"
                          className="w-24 rounded-lg border border-slate-400 bg-white p-2 font-semibold text-slate-900 disabled:opacity-50"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </section>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">

          <h2 className="text-xl font-bold text-slate-900">
            Order Summary
          </h2>

          <p className="mt-3 font-medium text-slate-600">
            Selected products: {selectedProducts.length}
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <p className="font-semibold text-blue-800">
                Available Budget
              </p>

              <p className="mt-2 text-2xl font-bold text-blue-900">
                {budget
                  ? money(remainingBudget)
                  : "Unavailable"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="font-semibold text-slate-700">
                Current Order Total
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {money(total)}
              </p>
            </div>

            <div className={`rounded-xl border p-5 ${
              exceedsBudget
                ? "border-red-200 bg-red-50"
                : "border-green-200 bg-green-50"
            }`}>
              <p className="font-semibold text-slate-700">
                Budget After Order
              </p>

              <p className={`mt-2 text-2xl font-bold ${
                exceedsBudget
                  ? "text-red-800"
                  : "text-green-800"
              }`}>
                {budget
                  ? money(budgetAfterOrder)
                  : "Unavailable"}
              </p>
            </div>

          </div>

          {exceedsBudget && (
            <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-5">

              <h3 className="text-lg font-bold text-red-900">
                Monthly Budget Limit Exceeded
              </h3>

              <p className="mt-2 font-medium text-red-800">
                Your order exceeds the available budget by{" "}
                {money(total - remainingBudget)}.
              </p>

              <p className="mt-2 text-sm text-red-800">
                Reduce the product quantities or contact
                your authorised budget manager.
              </p>

            </div>
          )}

          {budget &&
            remainingBudget > 0 &&
            selectedProducts.length > 0 &&
            validTotal &&
            !exceedsBudget && (
              <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 font-semibold text-green-800">
                Your order is within the available
                monthly budget.
              </div>
          )}

          <label
            htmlFor="order-remarks"
            className="mt-6 block text-sm font-semibold text-slate-700"
          >
            Order Remarks
          </label>

          <textarea
            id="order-remarks"
            value={remarks}
            disabled={submitting}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter order remarks or special instructions..."
            rows={3}
            className="mt-2 w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-900"
          />

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700"
            >
              {error}
            </p>
          )}

          {success && (
            <div className="mt-5 rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">

              <p>{success}</p>

              <Link
                href="/office/history"
                className="mt-3 inline-block font-bold text-blue-700 hover:underline"
              >
                View Order History &rarr;
              </Link>

            </div>
          )}

          <button
            type="button"
            onClick={submitOrder}
            disabled={!canSubmit}
            className="mt-6 w-full rounded-lg bg-blue-700 py-3.5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {submitting
              ? "Submitting Order..."
              : refreshing
                ? "Verifying Budget..."
                : !budget
                  ? "Budget Verification Required"
                  : remainingBudget <= 0
                    ? "Monthly Budget Exhausted"
                    : exceedsBudget
                      ? "Order Limit Exceeded"
                      : selectedProducts.length === 0
                        ? "Select Products to Continue"
                        : !validTotal
                          ? "Invalid Order Total"
                          : "Submit Order"}
          </button>

          <p className="mt-4 text-xs font-medium text-slate-600">
            All orders are verified against the current
            monthly budget by the database before acceptance.
          </p>

        </section>

      </div>
    </main>
  );
}