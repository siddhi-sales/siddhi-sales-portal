
"use client";

import {
  useEffect,
  useRef,
  useState,
  useMemo,
} from "react";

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
  image_path: string | null;
  image_url: string | null;
};

type OrderFormProps = {
  initialBudget: BranchBudget | null;
  initialQuantities?: Record<string, number>;
};

type PendingRequest = {
  requestId: string;
  items: {
    product_id: string;
    quantity: number;
  }[];
  remarks: string;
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

  const [quantities, setQuantities] = useState<
    Record<string, number>
  >(initialQuantities);

  const [budget, setBudget] =
    useState<BranchBudget | null>(initialBudget);

  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [showSelected, setShowSelected] = useState(false);

  const [selectedImage, setSelectedImage] =
    useState<Product | null>(null);

  const [pendingRequest, setPendingRequest] =
    useState<PendingRequest | null>(null);

  const [requestReady, setRequestReady] =
    useState(false);

  const submitLock = useRef(false);

  const storageKey =
    `siddhi-order-request-${initialBudget?.location_id || "unknown"}`;

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);

      if (saved) {
        const request =
          JSON.parse(saved) as PendingRequest;

        if (
          typeof request.requestId !== "string" ||
          !Array.isArray(request.items) ||
          typeof request.remarks !== "string"
        ) {
          throw new Error("Invalid saved request");
        }

        setPendingRequest(request);

        setQuantities(
          Object.fromEntries(
            request.items.map((item) => [
              item.product_id,
              item.quantity,
            ])
          )
        );

        setRemarks(request.remarks);

        setError(
          "A previous submission is awaiting confirmation. Retry the same request to avoid creating a duplicate order."
        );
      }

      setRequestReady(true);

    } catch {
      setError(
        "Unable to restore the previous order request. Check Order History before continuing."
      );
    }
  }, [storageKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("products")
          .select(`
            id,
            sku,
            product_name,
            category,
            brand_name,
            unit,
            unit_price,
            image_path
          `)
          .eq("is_active", true)
          .order("product_name");

        if (cancelled) return;

        if (error) {
          setError("Unable to load products.");
          return;
        }

        const imagePaths = [
          ...new Set(
            (data ?? [])
              .map((product) => product.image_path)
              .filter(
                (path): path is string => Boolean(path)
              )
          ),
        ];

        const imageUrls = new Map<string, string>();

        if (imagePaths.length > 0) {
          try {
            const {
              data: signedImages,
              error: imageError,
            } = await supabase.storage
              .from("product-images")
              .createSignedUrls(imagePaths, 3600);

            if (imageError) {
              console.error(
                "Photograph loading failed:",
                imageError.message
              );
            }

            for (const image of signedImages ?? []) {
              if (image.path && image.signedUrl) {
                imageUrls.set(
                  image.path,
                  image.signedUrl
                );
              }
            }
          } catch {
            console.error(
              "Unable to load product photographs."
            );
          }
        }

        const catalogue = (data ?? []).map(
          (product) => ({
            ...product,
            image_url: product.image_path
              ? imageUrls.get(product.image_path) ?? null
              : null,
          })
        );

        if (!cancelled) {
          setProducts(catalogue);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to connect to the server.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        products
          .map((product) => product.category)
          .filter(
            (value): value is string => Boolean(value)
          )
      )
    ).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch = [
        product.sku,
        product.product_name,
        product.category,
        product.brand_name,
        product.unit,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesCategory =
        !category || product.category === category;

      const matchesSelected =
        !showSelected ||
        (quantities[product.id] || 0) > 0;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSelected
      );
    });
  }, [
    products,
    search,
    category,
    showSelected,
    quantities,
  ]);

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

  const editingLocked =
    submitting || pendingRequest !== null;

  function updateQuantity(
    id: string,
    value: string
  ) {
    if (editingLocked) return;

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
    (product) =>
      (quantities[product.id] || 0) > 0
  );

  const total = selectedProducts.reduce(
    (sum, product) =>
      sum +
      Number(product.unit_price) *
        quantities[product.id],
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
        Number.isFinite(
          Number(product.unit_price)
        ) &&
        Number(product.unit_price) >= 0
    );

  const exceedsBudget =
    budget !== null &&
    Math.round(total * 100) >
      Math.round(remainingBudget * 100);

  const budgetAfterOrder =
    remainingBudget - total;

  const canSubmit =
    requestReady &&
    !loading &&
    !submitting &&
    !refreshing &&
    (
      pendingRequest !== null ||
      (
        budget !== null &&
        remainingBudget > 0 &&
        selectedProducts.length > 0 &&
        selectedProducts.length <= 500 &&
        remarks.length <= 2000 &&
        validTotal &&
        !exceedsBudget
      )
    );

  async function submitOrder() {
    if (submitLock.current || !canSubmit) {
      return;
    }

    setError("");
    setSuccess("");

    submitLock.current = true;
    setSubmitting(true);

    try {
      let request = pendingRequest;

      if (!request) {
        const latestBudget =
          await refreshBudget();

        if (!latestBudget) {
          setError(
            "Unable to verify your available budget."
          );
          return;
        }

        if (
          Math.round(total * 100) >
            Math.round(
              Number(
                latestBudget.remaining_budget
              ) * 100
            ) ||
          Number(
            latestBudget.remaining_budget
          ) <= 0
        ) {
          setError(
            "This order exceeds your available monthly budget."
          );
          return;
        }

        request = {
          requestId: crypto.randomUUID(),

          items: selectedProducts.map(
            (product) => ({
              product_id: product.id,
              quantity: quantities[product.id],
            })
          ),

          remarks: remarks.trim(),
        };

        sessionStorage.setItem(
          storageKey,
          JSON.stringify(request)
        );

        setPendingRequest(request);
      }

      const response = await fetch(
        "/api/orders/submit",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(request),

          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data?.success) {
        setError(
          `${
            data?.error ||
            "Order submission could not be confirmed."
          } Check Order History or retry the same request.`
        );

        await refreshBudget();
        return;
      }

      sessionStorage.removeItem(storageKey);

      setPendingRequest(null);

      const emailMessage =
        data.email_status === "sent"
          ? "Approval email accepted for delivery."
          : "Order saved. Approval email delivery is not yet confirmed.";

      setSuccess(
        `Order sent for approval successfully! Order Number: ${
          data.order_number
        }. Total: ${
          money(Number(data.total_amount))
        }. ${emailMessage}`
      );

      setQuantities({});
      setRemarks("");
      setShowSelected(false);

      await refreshBudget();

    } catch {
      setError(
        "Unable to confirm the order. Check Order History or retry the same request to avoid a duplicate."
      );

      await refreshBudget();

    } finally {
      setSubmitting(false);
      submitLock.current = false;
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 lg:px-8">

      <div className="mx-auto w-full max-w-[1900px]">

        <Link
          href="/office"
          className="mb-6 inline-block text-base font-semibold text-blue-700 hover:underline"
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

          <p className="mt-2 text-base text-slate-300">
            Select products and send your order
            to the state manager for approval.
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
              New orders cannot be submitted until
              your budget has been verified.
            </p>

          </div>
        )}

        <div className="mt-4 flex justify-end">

          <button
            type="button"
            onClick={() => refreshBudget()}
            disabled={refreshing || submitting}
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            {refreshing
              ? "Refreshing Budget..."
              : "Refresh Budget"}
          </button>

        </div>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

            <h2 className="text-2xl font-bold text-slate-900">
              Available Products
            </h2>

            <span className="rounded-lg bg-blue-50 px-5 py-3 font-semibold text-blue-700">
              {filteredProducts.length} of{" "}
              {products.length} Products
            </span>

          </div>

          <div className="mb-6 grid gap-4 lg:grid-cols-4">

            <input
              type="search"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search product, SKU or brand..."
              className="w-full rounded-xl border border-slate-300 bg-white px-5 py-4 text-base text-slate-900 placeholder:text-slate-500 lg:col-span-2"
            />

            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value)
              }
              className="rounded-xl border border-slate-300 bg-white px-5 py-4 text-base text-slate-900"
            >

              <option value="">
                All Categories
              </option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}

            </select>

            <button
              type="button"
              onClick={() =>
                setShowSelected(!showSelected)
              }
              className={`rounded-xl border px-5 py-4 font-semibold ${
                showSelected
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {showSelected
                ? "Show All Products"
                : `Selected Products (${selectedProducts.length})`}
            </button>

          </div>

          {loading ? (
            <p className="p-6 text-slate-600">
              Loading products...
            </p>
          ) : filteredProducts.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-8 text-center text-slate-600">
              No matching products found.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1150px] text-left text-base">

                <thead className="bg-slate-950 text-white">

                  <tr>
                    <th className="min-w-[150px] px-6 py-5">
                      Photograph
                    </th>

                    <th className="min-w-[250px] px-6 py-5">
                      Product
                    </th>

                    <th className="min-w-[140px] px-6 py-5">
                      Brand
                    </th>

                    <th className="px-6 py-5">
                      Unit
                    </th>

                    <th className="whitespace-nowrap px-6 py-5">
                      Unit Price
                    </th>

                    <th className="min-w-[180px] px-6 py-5">
                      Quantity
                    </th>

                    <th className="whitespace-nowrap px-6 py-5">
                      Line Total
                    </th>
                  </tr>

                </thead>

                <tbody>

                  {filteredProducts.map((product) => {
                    const quantity =
                      quantities[product.id] || 0;

                    return (
                      <tr
                        key={product.id}
                        className={`border-b border-slate-200 text-slate-800 ${
                          quantity > 0
                            ? "bg-blue-50"
                            : "hover:bg-slate-50"
                        }`}
                      >

                        <td className="px-6 py-5">

                          {product.image_url ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedImage(product)
                              }
                              className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 hover:border-blue-500"
                            >
                              <img
                                src={product.image_url}
                                alt={product.product_name}
                                loading="lazy"
                                className="h-full w-full object-contain"
                              />
                            </button>
                          ) : (
                            <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">

                              <span className="text-sm text-slate-500">
                                No Photo
                              </span>

                            </div>
                          )}

                        </td>

                        <td className="px-6 py-5">

                          <p className="text-lg font-bold text-slate-900">
                            {product.product_name}
                          </p>

                          <p className="mt-2 text-sm text-slate-500">
                            SKU: {product.sku}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {product.category || ""}
                          </p>

                        </td>

                        <td className="px-6 py-5">
                          {product.brand_name || "-"}
                        </td>

                        <td className="px-6 py-5">
                          {product.unit}
                        </td>

                        <td className="whitespace-nowrap px-6 py-5 text-lg font-semibold">
                          {money(
                            Number(product.unit_price)
                          )}
                        </td>

                        <td className="px-6 py-5">

                          <div className="flex items-center gap-2">

                            <button
                              type="button"
                              disabled={
                                editingLocked ||
                                quantity === 0
                              }
                              aria-label={`Decrease quantity for ${product.product_name}`}
                              onClick={() =>
                                updateQuantity(
                                  product.id,
                                  String(quantity - 1)
                                )
                              }
                              className="h-11 w-10 shrink-0 rounded-lg border border-slate-300 bg-white text-xl font-bold text-slate-800 disabled:opacity-40"
                            >
                              -
                            </button>

                            <input
                              type="number"
                              min="0"
                              max="2147483647"
                              step="1"
                              disabled={editingLocked}
                              aria-label={`Quantity for ${product.product_name}`}
                              value={quantity || ""}
                              onChange={(e) =>
                                updateQuantity(
                                  product.id,
                                  e.target.value
                                )
                              }
                              placeholder="0"
                              className="h-11 w-24 rounded-lg border border-slate-400 bg-white px-2 text-center text-lg font-semibold text-slate-900 disabled:opacity-50"
                            />

                            <button
                              type="button"
                              disabled={
                                editingLocked ||
                                quantity >= 2147483647
                              }
                              aria-label={`Increase quantity for ${product.product_name}`}
                              onClick={() =>
                                updateQuantity(
                                  product.id,
                                  String(quantity + 1)
                                )
                              }
                              className="h-11 w-10 shrink-0 rounded-lg bg-blue-600 text-xl font-bold text-white hover:bg-blue-700 disabled:opacity-40"
                            >
                              +
                            </button>

                          </div>

                        </td>

                        <td className="whitespace-nowrap px-6 py-5 text-lg font-bold text-green-700">
                          {money(
                            Number(product.unit_price) *
                              quantity
                          )}
                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          )}

        </section>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="text-2xl font-bold text-slate-900">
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

            <div
              className={`rounded-xl border p-5 ${
                exceedsBudget
                  ? "border-red-200 bg-red-50"
                  : "border-green-200 bg-green-50"
              }`}
            >

              <p className="font-semibold text-slate-700">
                Budget After Order
              </p>

              <p
                className={`mt-2 text-2xl font-bold ${
                  exceedsBudget
                    ? "text-red-800"
                    : "text-green-800"
                }`}
              >
                {pendingRequest
                  ? "Awaiting confirmation"
                  : budget
                    ? money(budgetAfterOrder)
                    : "Unavailable"}
              </p>

            </div>

          </div>

          {pendingRequest ? (
            <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-900">

              <h3 className="font-bold">
                Previous Submission Awaiting Confirmation
              </h3>

              <p className="mt-2">
                Your previous request has been saved.
                Retry the same request rather than
                creating another order.
              </p>

              <Link
                href="/office/history"
                className="mt-3 inline-block font-bold text-blue-700 hover:underline"
              >
                Check Order History &rarr;
              </Link>

            </div>
          ) : exceedsBudget ? (
            <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-5">

              <h3 className="text-lg font-bold text-red-900">
                Monthly Budget Limit Exceeded
              </h3>

              <p className="mt-2 font-medium text-red-800">
                Your order exceeds the available
                budget by{" "}
                {money(total - remainingBudget)}.
              </p>

              <p className="mt-2 text-sm text-red-800">
                Reduce the product quantities or contact
                your authorised budget manager.
              </p>

            </div>
          ) : (
            budget &&
            remainingBudget > 0 &&
            selectedProducts.length > 0 &&
            validTotal && (
              <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 font-semibold text-green-800">
                Your order is within the available
                monthly budget.
              </div>
            )
          )}

          <label
            htmlFor="order-remarks"
            className="mt-6 block text-base font-semibold text-slate-700"
          >
            Order Remarks
          </label>

          <textarea
            id="order-remarks"
            value={remarks}
            disabled={editingLocked}
            maxLength={2000}
            onChange={(e) =>
              setRemarks(e.target.value)
            }
            placeholder="Enter order remarks or special instructions..."
            rows={3}
            className="mt-2 w-full rounded-lg border border-slate-400 bg-white p-4 text-base text-slate-900"
          />

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-lg bg-red-50 p-4 font-semibold text-red-700"
            >
              {error}
            </p>
          )}

          {success && (
            <div className="mt-5 rounded-lg bg-green-50 p-4 font-semibold text-green-800">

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
            className="mt-6 w-full rounded-lg bg-blue-700 py-4 text-lg font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >

            {submitting
              ? "Sending for Approval..."
              : refreshing
                ? "Verifying Budget..."
                : !requestReady
                  ? "Checking Previous Requests..."
                  : pendingRequest
                    ? "Retry Previous Submission"
                    : !budget
                      ? "Budget Verification Required"
                      : remainingBudget <= 0
                        ? "Monthly Budget Exhausted"
                        : exceedsBudget
                          ? "Order Limit Exceeded"
                          : selectedProducts.length === 0
                            ? "Select Products to Continue"
                            : selectedProducts.length > 500
                              ? "Maximum 500 Products per Order"
                              : !validTotal
                                ? "Invalid Order Total"
                                : "Send for Approval"}

          </button>

          <p className="mt-4 text-sm font-medium text-slate-600">
            Your order will be sent to the assigned
            state manager for approval. The database
            verifies the monthly budget before acceptance.
            Siddhi Sales will process the order after
            approval.
          </p>

        </section>

      </div>

      {selectedImage && selectedImage.image_url && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5"
          onClick={() => setSelectedImage(null)}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedImage.product_name}
            className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSelectedImage(null);
              }
            }}
          >

            <div className="mb-5 flex items-center justify-between gap-4">

              <h2 className="text-2xl font-bold text-slate-900">
                {selectedImage.product_name}
              </h2>

              <button
                autoFocus
                type="button"
                onClick={() =>
                  setSelectedImage(null)
                }
                className="rounded-lg bg-slate-100 px-5 py-3 font-semibold text-slate-700"
              >
                Close
              </button>

            </div>

            <img
              src={selectedImage.image_url}
              alt={selectedImage.product_name}
              className="mx-auto max-h-[60vh] w-full object-contain"
            />

            <p className="mt-5 text-center text-2xl font-bold text-green-700">
              {money(
                Number(selectedImage.unit_price)
              )}
            </p>

          </div>

        </div>
      )}

    </main>
  );
}
