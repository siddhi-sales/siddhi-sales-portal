import { Suspense } from "react";
import Link from "next/link";
import { requireOfficeUser } from "@/lib/office-auth";
import { getRepeatOrder } from "@/lib/repeat-order";
import OrderForm from "./order-form";
import type { BranchBudget } from "../budget-summary";

type PageProps = {
  searchParams: Promise<{
    repeat?: string | string[];
  }>;
};

export default function PlaceOrderPage({
  searchParams,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <p className="p-8 font-semibold text-slate-900">
          Loading order placement...
        </p>
      }
    >
      <OrderPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderPageContent({
  searchParams,
}: PageProps) {
  const { supabase } = await requireOfficeUser();

  const params = await searchParams;

  const repeatId =
    typeof params.repeat === "string"
      ? params.repeat
      : "";

  const { data, error } = await supabase.rpc(
    "get_my_branch_budget"
  );

  const budget: BranchBudget | null =
    error || !data
      ? null
      : (data as BranchBudget);

  if (params.repeat !== undefined) {
    try {
      const previousOrder =
        await getRepeatOrder(repeatId);

      return (
        <div>
          <div className="mx-auto mt-6 max-w-6xl rounded-xl border border-blue-200 bg-blue-50 p-6">

            <h2 className="text-xl font-bold text-blue-900">
              Repeat Order
            </h2>

            <p className="mt-2 font-semibold text-blue-800">
              Previous Order: {previousOrder.orderNumber}
            </p>

            <p className="mt-2 text-sm text-blue-800">
              Previous product quantities have been retrieved.
              You can modify quantities, add products or
              remove products before submitting.
            </p>

            <p className="mt-2 text-sm text-blue-800">
              Current product prices and monthly budget
              restrictions will apply.
            </p>

            {previousOrder.unavailableProducts.length > 0 && (
              <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-4">

                <p className="font-bold text-orange-900">
                  Unavailable Products
                </p>

                <ul className="mt-2 list-disc pl-5 text-orange-800">
                  {previousOrder.unavailableProducts.map(
                    (product) => (
                      <li key={product}>{product}</li>
                    )
                  )}
                </ul>

                <p className="mt-2 text-sm text-orange-800">
                  These products will not be included
                  in the repeated order.
                </p>

              </div>
            )}

            <Link
              href="/office/orders"
              className="mt-4 inline-block font-semibold text-blue-700 hover:underline"
            >
              Cancel Repeat Order
            </Link>

          </div>

          <OrderForm
            key={repeatId}
            initialBudget={budget}
            initialQuantities={previousOrder.quantities}
          />
        </div>
      );
    } catch {
      return (
        <main className="min-h-screen bg-slate-100 p-8">

          <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">

            <h1 className="text-2xl font-bold text-red-800">
              Unable to Repeat Order
            </h1>

            <p className="mt-3 text-slate-700">
              This order is unavailable, access is denied,
              or its products could not be retrieved.
            </p>

            <Link
              href="/office/history"
              className="mt-5 inline-block font-semibold text-blue-700 hover:underline"
            >
              &larr; Back to Order History
            </Link>

          </div>

        </main>
      );
    }
  }

  return (
    <OrderForm
      key="new-order"
      initialBudget={budget}
    />
  );
}