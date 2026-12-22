
"use client";

import { useMemo, useState } from "react";
import { updateProduct, deactivateProduct } from "./actions";
import GSTPriceFields from "./gst-price-fields";

type Product = {
  id: string;
  sku: string;
  product_name: string;
  category: string | null;
  brand_name: string | null;
  unit: string;
  unit_price: number;
  base_price: number | null;
  gst_rate: number | null;
  gst_amount: number | null;
  price_includes_gst: boolean;
  image_path: string | null;
  image_url?: string | null;
};

function formatPrice(value: number | null) {
  if (value === null || value === undefined) {
    return "-";
  }

  return Number(value).toFixed(2);
}

export default function ProductSearch({
  products,
}: {
  products: Product[];
}) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) =>
      [
        product.sku,
        product.product_name,
        product.category,
        product.brand_name,
        product.unit,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [products, search]);

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-600";

  return (
    <div className="space-y-6">

      {editing && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Edit Product
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Update product information and pricing.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>

          <form
            key={editing.id}
            action={updateProduct}
            className="space-y-5"
          >
            <input
              type="hidden"
              name="id"
              value={editing.id}
            />

            <div className="grid gap-4 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  SKU
                </label>
                <input
                  name="sku"
                  defaultValue={editing.sku}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Product Name
                </label>
                <input
                  name="product_name"
                  defaultValue={editing.product_name}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Category
                </label>
                <input
                  name="category"
                  defaultValue={editing.category ?? ""}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Brand Name
                </label>
                <input
                  name="brand_name"
                  defaultValue={editing.brand_name ?? ""}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Unit
                </label>

                <select
                  name="unit"
                  defaultValue={editing.unit}
                  required
                  className={inputClass}
                >
                  {Array.from(
                    new Set([
                      editing.unit,
                      "Piece",
                      "Packet",
                      "Box",
                      "Ream",
                      "Set",
                      "Bottle",
                      "Roll",
                      "Dozen",
                      "Bundle",
                    ])
                  ).map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Current Photograph
                </label>

                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {editing.image_url ? (
                    <img
                      src={editing.image_url}
                      alt={editing.product_name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">
                      No Photo
                    </span>
                  )}
                </div>
              </div>

            </div>

            <GSTPriceFields
              initialPrice={
                editing.price_includes_gst
                  ? Number(editing.unit_price)
                  : Number(
                      editing.base_price ??
                        editing.unit_price
                    )
              }
              initialGstRate={editing.gst_rate}
              initialIncludesGST={
                editing.price_includes_gst
              }
            />

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Product Catalogue
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                Search and manage your active products.
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
              {filteredProducts.length} of {products.length} Products
            </span>

          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product name, category or brand..."
            className={inputClass}
          />
        </div>

        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="border-b border-slate-200 bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-4">Photo</th>
                <th className="px-4 py-4">SKU</th>
                <th className="px-4 py-4">Product Name</th>
                <th className="px-4 py-4">Category</th>
                <th className="px-4 py-4">Brand Name</th>
                <th className="px-4 py-4">Unit</th>
                <th className="px-4 py-4">Base Price</th>
                <th className="px-4 py-4">GST %</th>
                <th className="px-4 py-4">GST Amount</th>
                <th className="px-4 py-4">Final Price</th>
                <th className="px-4 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">

              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="text-slate-700 hover:bg-slate-50"
                  >

                    <td className="px-4 py-3">
                      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">

                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.product_name}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-center text-xs text-slate-500">
                            No Photo
                          </span>
                        )}

                      </div>
                    </td>

                    <td className="px-4 py-4 font-medium text-slate-900">
                      {product.sku}
                    </td>

                    <td className="px-4 py-4 font-semibold text-slate-900">
                      {product.product_name}
                    </td>

                    <td className="px-4 py-4">
                      {product.category || "-"}
                    </td>

                    <td className="px-4 py-4">
                      {product.brand_name || "-"}
                    </td>

                    <td className="px-4 py-4">
                      {product.unit}
                    </td>

                    <td className="px-4 py-4">
                      {product.base_price !== null
                        ? `\u20B9${formatPrice(product.base_price)}`
                        : "-"}
                    </td>

                    <td className="px-4 py-4">
                      {product.gst_rate !== null
                        ? `${Number(product.gst_rate)}%`
                        : "-"}
                    </td>

                    <td className="px-4 py-4">
                      {product.gst_amount !== null
                        ? `\u20B9${formatPrice(product.gst_amount)}`
                        : "-"}
                    </td>

                    <td className="px-4 py-4 font-bold text-green-700">
                      &#8377;{formatPrice(product.unit_price)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">

                        <button
                          type="button"
                          onClick={() => {
                            setEditing(product);
                            window.scrollTo({
                              top: 0,
                              behavior: "smooth",
                            });
                          }}
                          className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          Edit
                        </button>

                        <form
                          action={deactivateProduct}
                          onSubmit={(e) => {
                            if (
                              !window.confirm(
                                `Deactivate ${product.product_name}?`
                              )
                            ) {
                              e.preventDefault();
                            }
                          }}
                        >
                          <input
                            type="hidden"
                            name="id"
                            value={product.id}
                          />

                          <button
                            type="submit"
                            className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-700 hover:bg-red-100"
                          >
                            Deactivate
                          </button>
                        </form>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
