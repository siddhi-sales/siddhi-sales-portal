

"use client";

import { useMemo, useState } from "react";
import { updateProduct, deactivateProduct } from "./actions";

type Product = {
  id: string;
  sku: string;
  product_name: string;
  category: string | null;
  brand_name: string | null;
  unit: string;
  unit_price: number;
};

export default function ProductSearch({
  products,
}: {
  products: Product[];
}) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter((product) =>
      [
        product.sku,
        product.product_name,
        product.category,
        product.brand_name,
      ].some((value) => value?.toLowerCase().includes(term))
    );
  }, [products, search]);

  return (
    <div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search SKU, product, category or brand..."
        className="mb-6 w-full rounded-lg border border-slate-400 p-3 text-slate-950 placeholder:text-slate-500"
      />

      {editing && (
        <form
          action={updateProduct}
          className="mb-6 grid gap-4 rounded-xl border border-blue-300 bg-blue-50 p-5 md:grid-cols-2"
        >
          <h3 className="text-lg font-bold text-slate-950 md:col-span-2">
            Edit Product
          </h3>

          <input type="hidden" name="id" value={editing.id} />

          {[
            { name: "sku", label: "SKU", value: editing.sku },
            { name: "product_name", label: "Product Name", value: editing.product_name },
            { name: "category", label: "Category", value: editing.category ?? "" },
            { name: "brand_name", label: "Brand Name", value: editing.brand_name ?? "" },
            { name: "unit", label: "Unit", value: editing.unit },
            { name: "unit_price", label: "Price (₹)", value: String(editing.unit_price) },
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm font-semibold text-slate-950">
                {field.label}
              </label>
              <input
                name={field.name}
                defaultValue={field.value}
                required={["sku", "product_name", "unit", "unit_price"].includes(field.name)}
                type={field.name === "unit_price" ? "number" : "text"}
                min={field.name === "unit_price" ? "0" : undefined}
                step={field.name === "unit_price" ? "0.01" : undefined}
                className="w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-950"
              />
            </div>
          ))}

          <div className="flex gap-3 md:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-blue-800 px-5 py-3 font-semibold text-white"
            >
              Save Changes
            </button>

            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-400 bg-white px-5 py-3 font-semibold text-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <p className="mb-3 text-sm font-medium text-slate-700">
        Showing {filteredProducts.length} of {products.length} products
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950 text-white">
            <tr>
              <th className="p-4">SKU</th>
              <th className="p-4">Product Name</th>
              <th className="p-4">Category</th>
              <th className="p-4">Brand Name</th>
              <th className="p-4">Unit</th>
              <th className="p-4">Price (₹)</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id} className="border-b border-slate-200 text-slate-800">
                <td className="p-4">{product.sku}</td>
                <td className="p-4 font-semibold">{product.product_name}</td>
                <td className="p-4">{product.category || "General"}</td>
                <td className="p-4">{product.brand_name || "—"}</td>
                <td className="p-4">{product.unit}</td>
                <td className="p-4">₹{Number(product.unit_price).toFixed(2)}</td>

                <td className="p-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(product)}
                      className="rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white"
                    >
                      Edit
                    </button>

                    <form action={deactivateProduct}>
                      <input type="hidden" name="id" value={product.id} />
                      <button
                        type="submit"
                        className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white"
                      >
                        Deactivate
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}

            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-600">
                  No matching products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
