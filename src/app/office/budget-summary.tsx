export type BranchBudget = {
  location_id: string;
  branch_name: string;
  branch_code: string;
  monthly_budget: number;
  utilised_budget: number;
  remaining_budget: number;
  monthly_orders: number;
  utilisation_percentage: number | null;
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function BudgetSummary({
  budget,
}: {
  budget: BranchBudget;
}) {

  const percentage =
    Number(budget.utilisation_percentage ?? 0);

  const remaining =
    Number(budget.remaining_budget);

  const progressColor =
    remaining <= 0 || percentage >= 90
      ? "bg-red-600"
      : percentage >= 70
        ? "bg-amber-500"
        : "bg-green-600";

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="text-xl font-bold text-slate-900">
        Monthly Budget Overview
      </h2>

      <p className="mt-2 text-sm font-medium text-slate-600">
        Current month budget and order utilisation.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">

          <p className="text-sm font-semibold text-blue-800">
            Allocated Budget
          </p>

          <p className="mt-3 text-2xl font-bold text-blue-900">
            {money(budget.monthly_budget)}
          </p>

        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">

          <p className="text-sm font-semibold text-amber-800">
            Utilised Budget
          </p>

          <p className="mt-3 text-2xl font-bold text-amber-900">
            {money(budget.utilised_budget)}
          </p>

        </div>

        <div className={`rounded-xl border p-5 ${
          remaining <= 0
            ? "border-red-200 bg-red-50"
            : "border-green-200 bg-green-50"
        }`}>

          <p className="text-sm font-semibold text-slate-700">
            Remaining Budget
          </p>

          <p className={`mt-3 text-2xl font-bold ${
            remaining <= 0
              ? "text-red-800"
              : "text-green-800"
          }`}>
            {money(remaining)}
          </p>

        </div>

        <div className="rounded-xl border border-purple-200 bg-purple-50 p-5">

          <p className="text-sm font-semibold text-purple-800">
            Monthly Orders
          </p>

          <p className="mt-3 text-2xl font-bold text-purple-900">
            {budget.monthly_orders}
          </p>

        </div>

      </div>

      <div className="mt-8">

        <div className="mb-3 flex items-center justify-between">

          <p className="font-bold text-slate-900">
            Budget Utilisation
          </p>

          <p className="font-bold text-slate-900">
            {budget.utilisation_percentage === null
              ? "N/A"
              : `${percentage.toFixed(2)}%`}
          </p>

        </div>

        <div className="h-4 overflow-hidden rounded-full bg-slate-200">

          <div
            className={`h-full rounded-full ${progressColor}`}
            style={{
              width: `${Math.min(
                100,
                Math.max(0, percentage)
              )}%`,
            }}
          />

        </div>

      </div>

      {remaining <= 0 ? (

        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 font-semibold text-red-800">

          Your monthly budget has been exhausted.
          Please contact the authorised budget manager
          before placing additional orders.

        </div>

      ) : percentage >= 90 ? (

        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 font-semibold text-amber-800">

          Warning: You have utilised at least 90%
          of your monthly budget.

        </div>

      ) : (

        <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 font-semibold text-green-800">

          Available budget for new orders: {money(remaining)}

        </div>

      )}

    </section>
  );
}