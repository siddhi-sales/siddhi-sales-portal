"use client";

import { useState } from "react";
import { calculateGST } from "@/lib/gst-calculation";

type Props = {
  initialPrice?: number;
  initialGstRate?: number | null;
  initialIncludesGST?: boolean;
};

export default function GSTPriceFields({
  initialPrice,
  initialGstRate = null,
  initialIncludesGST = false,
}: Props) {
  const [price, setPrice] = useState(
    initialPrice === undefined ? "" : String(initialPrice)
  );

  const [gst, setGst] = useState(
    initialGstRate === null ? "" : String(initialGstRate)
  );

  const [includesGST, setIncludesGST] = useState(
    initialIncludesGST
  );

  let result = null;
  let error = "";

  if (price.trim() !== "") {
    try {
      result = calculateGST(
        Number(price),
        gst === "" ? null : Number(gst),
        includesGST
      );
    } catch {
      error = "Please enter a valid price and GST rate.";
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-950 placeholder:text-slate-500";

  return (
    <div className="grid gap-5 md:col-span-2 md:grid-cols-2">

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-950">
          Product Price (&#8377;) *
        </label>

        <input
          name="entered_price"
          type="number"
          min="0"
          max="100000000"
          step="0.01"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Enter product price"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-950">
          GST Percentage (Optional)
        </label>

        <input
          name="gst_rate"
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={gst}
          onChange={(e) => setGst(e.target.value)}
          placeholder="Example: 18"
          className={inputClass}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {["0", "5", "12", "18", "28"].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setGst(rate)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                gst === rate
                  ? "border-blue-800 bg-blue-800 text-white"
                  : "border-slate-300 bg-white text-slate-800"
              }`}
            >
              {rate}%
            </button>
          ))}

          <button
            type="button"
            onClick={() => setGst("")}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-semibold text-slate-950">
          GST Pricing Method
        </label>

        <select
          name="price_includes_gst"
          value={includesGST ? "true" : "false"}
          onChange={(e) =>
            setIncludesGST(e.target.value === "true")
          }
          className={inputClass}
        >
          <option value="false">
            Price excludes GST - Add GST
          </option>

          <option value="true">
            Price includes GST - GST already included
          </option>
        </select>
      </div>

      <div className="rounded-xl border border-green-300 bg-green-50 p-5 md:col-span-2">

        <h3 className="mb-4 font-bold text-slate-950">
          Price Calculation
        </h3>

        {error && (
          <p className="text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="space-y-3 text-slate-800">

          <div className="flex justify-between">
            <span>Base Price</span>
            <span>
              {result?.basePrice == null
                ? "Not specified"
                : `Rs. ${result.basePrice.toFixed(2)}`}
            </span>
          </div>

          <div className="flex justify-between">
            <span>GST Percentage</span>
            <span>
              {gst === "" ? "Not specified" : `${gst}%`}
            </span>
          </div>

          <div className="flex justify-between">
            <span>GST Amount</span>
            <span>
              {result?.gstAmount == null
                ? "Not specified"
                : `Rs. ${result.gstAmount.toFixed(2)}`}
            </span>
          </div>

          <div className="flex justify-between border-t border-green-300 pt-4 text-xl font-bold text-green-800">
            <span>Final Price</span>
            <span>
              &#8377;{result?.finalPrice.toFixed(2) ?? "0.00"}
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}