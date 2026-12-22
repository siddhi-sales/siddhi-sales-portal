
"use client";

import { useRef, useState } from "react";

type Props = {
  id: string;
  token: string;
  decision: "approve" | "reject";
};

export default function ApprovalForm({
  id,
  token,
  decision,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");
  const [orderNumber, setOrderNumber] = useState("");

  const submitLock = useRef(false);

  const approving = decision === "approve";

  async function confirmDecision() {
    if (submitLock.current || success) return;

    submitLock.current = true;
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "/api/approval/confirm",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id,
            token,
            decision,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ||
            "Unable to confirm decision."
        );
      }

      setOrderNumber(result.order_number);
      setMessage(result.message);
      setSuccess(true);

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

    } finally {
      setLoading(false);
      submitLock.current = false;
    }
  }

  if (success) {
    return (
      <div
        className={`mt-6 rounded-xl border p-6 text-center ${
          approving
            ? "border-green-200 bg-green-50"
            : "border-red-200 bg-red-50"
        }`}
      >
        <h3 className={`text-2xl font-bold ${
          approving
            ? "text-green-800"
            : "text-red-800"
        }`}>
          {approving
            ? "Order Approved"
            : "Order Cancelled"}
        </h3>

        <p className="mt-3 font-semibold text-slate-800">
          Order: {orderNumber}
        </p>

        <p className="mt-2 text-slate-600">
          {message}
        </p>

        <p className="mt-4 text-sm text-slate-500">
          You may now close this page.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6">

      <p className="text-slate-600">
        {approving
          ? "Please confirm that you want to approve this order."
          : "Please confirm that you want to cancel this order."}
      </p>

      <button
        type="button"
        onClick={confirmDecision}
        disabled={loading}
        className={`mt-6 w-full rounded-xl px-5 py-4 text-lg font-semibold text-white disabled:opacity-50 ${
          approving
            ? "bg-green-700 hover:bg-green-800"
            : "bg-red-700 hover:bg-red-800"
        }`}
      >
        {loading
          ? "Processing..."
          : approving
            ? "Confirm Approval"
            : "Confirm Cancellation"}
      </button>

      {message && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {message}
        </div>
      )}

      <p className="mt-4 text-center text-sm text-slate-500">
        Once confirmed, this decision cannot be
        changed using the approval link.
      </p>

    </div>
  );
}
