
"use client";

import { useMemo, useState } from "react";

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
  image_path: string | null;
  image_url: string | null;
};

function formatPrice(value: number | null) {
  if (value === null || value === undefined) {
    return "-";
  }

  return Number(value).toFixed(2);
}

export default function OfficeProductSearch({
  products,
}: {
  products: Product[];
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedImage, setSelectedImage] =
    useState<Product | null>(null);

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

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  return (
    <div className="space-y-6">

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <h2 className="text-2xl font-bold text-slate-900">
            Available Products
          </h2>

          <span className="rounded-lg bg-blue-50 px-5 py-3 text-base font-semibold text-blue-700">
            {filteredProducts.length} of {products.length} Products
          </span>

        </div>

        <div className="grid gap-4 md:grid-cols-3">

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, SKU or brand..."
            className="w-full rounded-xl border border-slate-300 bg-white px-5 py-4 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-600 md:col-span-2"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-5 py-4 text-base text-slate-900 outline-none focus:border-blue-600"
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}

          </select>

        </div>

      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[1200px] text-left text-base">

            <thead className="border-b border-slate-200 bg-slate-100 text-slate-800">

              <tr>
                <th className="min-w-[150px] px-6 py-5">
                  Photograph
                </th>

                <th className="min-w-[100px] px-6 py-5">
                  SKU
                </th>

                <th className="min-w-[220px] px-6 py-5">
                  Product Name
                </th>

                <th className="min-w-[150px] px-6 py-5">
                  Category
                </th>

                <th className="min-w-[150px] px-6 py-5">
                  Brand
                </th>

                <th className="px-6 py-5">
                  Unit
                </th>

                <th className="whitespace-nowrap px-6 py-5">
                  Base Price
                </th>

                <th className="whitespace-nowrap px-6 py-5">
                  GST %
                </th>

                <th className="whitespace-nowrap px-6 py-5">
                  GST Amount
                </th>

                <th className="whitespace-nowrap px-6 py-5">
                  Final Price
                </th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-200">

              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-16 text-center text-lg text-slate-500"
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

                    <td className="px-6 py-5 font-semibold text-slate-900">
                      {product.sku}
                    </td>

                    <td className="px-6 py-5 text-lg font-semibold text-slate-900">
                      {product.product_name}
                    </td>

                    <td className="px-6 py-5">
                      {product.category || "-"}
                    </td>

                    <td className="px-6 py-5">
                      {product.brand_name || "-"}
                    </td>

                    <td className="px-6 py-5">
                      {product.unit}
                    </td>

                    <td className="whitespace-nowrap px-6 py-5">
                      {product.base_price !== null
                        ? `\u20B9${formatPrice(product.base_price)}`
                        : "-"}
                    </td>

                    <td className="px-6 py-5">
                      {product.gst_rate !== null
                        ? `${Number(product.gst_rate)}%`
                        : "-"}
                    </td>

                    <td className="whitespace-nowrap px-6 py-5">
                      {product.gst_amount !== null
                        ? `\u20B9${formatPrice(product.gst_amount)}`
                        : "-"}
                    </td>

                    <td className="whitespace-nowrap px-6 py-5 text-lg font-bold text-green-700">
                      &#8377;{formatPrice(product.unit_price)}
                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>

        </div>

      </div>

      {selectedImage && selectedImage.image_url && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5"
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

              <h2 className="text-xl font-bold text-slate-900">
                {selectedImage.product_name}
              </h2>

              <button
                autoFocus
                type="button"
                onClick={() => setSelectedImage(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>

            </div>

            <img
              src={selectedImage.image_url}
              alt={selectedImage.product_name}
              className="mx-auto max-h-[60vh] w-full object-contain"
            />

            <div className="mt-5 text-center">

              <p className="text-base text-slate-600">
                {selectedImage.brand_name || ""}
              </p>

              <p className="mt-2 text-2xl font-bold text-green-700">
                &#8377;{formatPrice(selectedImage.unit_price)}
              </p>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
