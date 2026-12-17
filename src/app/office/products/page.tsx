import Link from "next/link";
import { requireOfficeUser } from "@/lib/office-auth";

export default async function OfficeProductsPage() {
  const { supabase } = await requireOfficeUser();

  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, sku, product_name, category, brand_name, unit, unit_price"
    )
    .eq("is_active", true)
    .order("product_name", { ascending: true });

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/office"
          className="inline-block mb-6 font-semibold text-blue-700 hover:underline"
        >
          &larr; Back to Office Dashboard
        </Link>

        <header className="rounded-xl bg-slate-950 p-6 text-white">

          <p className="text-sm text-slate-300">
            Siddhi Sales
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Product Catalogue
          </h1>

          <p className="mt-2 text-slate-300">
            Browse available stationery products and prices.
          </p>

        </header>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Available Products
          </h2>

          {error ? (

            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              Unable to load products. Please contact Siddhi Sales administration.
            </p>

          ) : !products || products.length === 0 ? (

            <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-600">
              No products are currently available.
            </p>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-950 text-white">

                  <tr>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Product Name</th>
                    <th className="p-4">Brand Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Unit</th>
                    <th className="p-4">Price (&#8377;)</th>
                  </tr>

                </thead>

                <tbody>

                  {products.map((product) => (

                    <tr
                      key={product.id}
                      className="border-b border-slate-200 text-slate-800 hover:bg-slate-50"
                    >

                      <td className="p-4">
                        {product.sku}
                      </td>

                      <td className="p-4 font-semibold">
                        {product.product_name}
                      </td>

                      <td className="p-4">
                        {product.brand_name || "-"}
                      </td>

                      <td className="p-4">
                        {product.category || "General"}
                      </td>

                      <td className="p-4">
                        {product.unit}
                      </td>

                      <td className="p-4 font-semibold">
                        &#8377;{Number(product.unit_price).toFixed(2)}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          <p className="mt-5 text-sm text-slate-500">
            Product prices are managed by Siddhi Sales administration.
          </p>

        </section>

      </div>
    </main>
  );
}