
import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getApprovalConfig } from "@/lib/approval/config";

import {
  isValidApprovalToken,
  verifyApprovalToken,
} from "@/lib/approval/token";

import ApprovalForm from "./approval-form";

type PageProps = {
  searchParams: Promise<{
    id?: string;
    token?: string;
    decision?: string;
  }>;
};

function Notice({ message }: { message: string }) {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg text-center">

        <img
          src="/siddhi-sales-icon.png"
          alt="Siddhi Sales"
          className="mx-auto mb-4 h-20 w-20 object-contain"
        />

        <h1 className="text-2xl font-bold text-slate-900">
          Siddhi Sales
        </h1>

        <p className="mt-5 text-slate-600">
          {message}
        </p>

      </div>
    </main>
  );
}

async function ApprovalContent({
  searchParams,
}: PageProps) {
  await connection();

  const { id, token, decision } =
    await searchParams;

  try {
    getApprovalConfig();
  } catch {
    return (
      <Notice message="Approval service unavailable." />
    );
  }

  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
    typeof token !== "string" ||
    !isValidApprovalToken(token) ||
    (
      decision !== "approve" &&
      decision !== "reject"
    )
  ) {
    return <Notice message="Invalid approval link." />;
  }

  const admin = createAdminClient();

  const { data: approval, error } = await admin
    .from("order_approvals")
    .select(
      "order_id, token_hash, approval_status, expires_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (
    error ||
    !approval ||
    !verifyApprovalToken(
      token,
      approval.token_hash
    )
  ) {
    return <Notice message="Invalid approval link." />;
  }

  if (approval.approval_status !== "pending") {
    return (
      <Notice message="This approval request has already been processed." />
    );
  }

  if (
    !Number.isFinite(Date.parse(approval.expires_at)) ||
    Date.parse(approval.expires_at) <= Date.now()
  ) {
    return (
      <Notice message="This approval link has expired. Please contact Siddhi Sales." />
    );
  }

  const { data: order, error: orderError } =
    await admin
      .from("orders")
      .select(
        "order_number, order_status, total_amount, submitted_at"
      )
      .eq("id", approval.order_id)
      .single();

  if (
    orderError ||
    !order ||
    order.order_status !== "pending_approval"
  ) {
    return (
      <Notice message="This order is no longer awaiting approval." />
    );
  }

  const approving = decision === "approve";

  const totalAmount = new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
    }
  ).format(Number(order.total_amount));

  const submittedDate = new Intl.DateTimeFormat(
    "en-IN",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }
  ).format(new Date(order.submitted_at));

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">

      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-xl">

        <div className="bg-slate-950 p-8 text-center text-white">

          <img
            src="/siddhi-sales-icon.png"
            alt="Siddhi Sales"
            className="mx-auto mb-4 h-20 w-20 object-contain"
          />

          <h1 className="text-3xl font-bold">
            Siddhi Sales
          </h1>

          <p className="mt-2 text-slate-300">
            Procurement Portal
          </p>

        </div>

        <div className="p-8">

          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Order Approval
          </p>

          <h2 className="mt-3 text-2xl font-bold text-slate-900">
            {approving
              ? "Approve Order"
              : "Cancel Order"}
          </h2>

          <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5">

            <div>
              <p className="text-sm text-slate-500">
                Order Number
              </p>

              <p className="font-bold text-slate-900">
                {order.order_number}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Submitted On
              </p>

              <p className="font-semibold text-slate-900">
                {submittedDate}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Total Order Amount
              </p>

              <p className="text-2xl font-bold text-slate-900">
                {totalAmount}
              </p>
            </div>

            <div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
                Pending Approval
              </span>
            </div>

          </div>

          <ApprovalForm
            id={id}
            token={token}
            decision={decision}
          />

        </div>

      </div>

    </main>
  );
}

export const metadata = {
  title: "Order Approval | Siddhi Sales",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ApprovalPage(
  props: PageProps
) {
  return (
    <Suspense fallback={
      <Notice message="Verifying approval link..." />
    }>
      <ApprovalContent {...props} />
    </Suspense>
  );
}
