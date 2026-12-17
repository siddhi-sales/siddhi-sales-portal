
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const statuses = [
  "submitted",
  "approved",
  "processing",
  "dispatched",
  "delivered",
  "rejected",
  "cancelled",
];

export default function StatusSelector({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: string;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function updateStatus(newStatus: string) {
    const previousStatus = status;
    setStatus(newStatus);
    setMessage("");
    setLoading(true);

    const supabase = createClient();

    const { error } = await supabase.rpc("update_order_status", {
      p_order_id: orderId,
      p_new_status: newStatus,
    });

    setLoading(false);

    if (error) {
      setStatus(previousStatus);
      setMessage("Update failed. Please try again.");
      return;
    }

    setMessage("Status updated successfully.");
  }

  return (
    <div className="min-w-40">
      <select
        value={status}
        disabled={loading}
        onChange={(event) => updateStatus(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-800 disabled:opacity-50"
      >
        {statuses.map((item) => (
          <option key={item} value={item}>
            {item.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())}
          </option>
        ))}
      </select>

      {loading && (
        <p className="mt-1 text-xs text-slate-500">Updating...</p>
      )}

      {message && (
        <p className={`mt-1 text-xs ${message.includes("failed") ? "text-red-600" : "text-green-700"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
