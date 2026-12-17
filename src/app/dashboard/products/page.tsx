
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addProduct, updateProduct } from "./actions";
import ProductSearch from "./product-search";

export default async function ProductsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") redirect("/");

  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, sku, product_name, category, brand_name, unit, unit_price"
    )
    .eq("is_active", true)
    .order("product_name");

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <Link href="/dashboard" className="text-sm font-semibold text-blue-800">
          ← Back to Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-slate-950">
          Products Management
        </h1>

        <p className="mt-2 text-slate-700">
          Manage your stationery catalogue, brands and prices.
        </p>

        <section className="mt-8 rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-slate-950">
            Add New Product
          </h2>

          <form action={addProduct} className="grid gap-5 md:grid-cols-2">

            {[
              { name: "sku", label: "SKU *", placeholder: "Example: PEN001" },
              { name: "product_name", label: "Product Name *", placeholder: "Example: Ball Pen" },
              { name: "category", label: "Category", placeholder: "Example: Writing" },
              { name: "brand_name", label: "Brand Name", placeholder: "Example: Cello" },
            ].map((field) => (
              <div key={field.name}>
                <label className="mb-2 block text-sm font-semibold text-slate-950">
                  {field.label}
                </label>
                <input
                  name={field.name}
                  required={field.name === "sku" || field.name === "product_name"}
                  placeholder={field.placeholder}
                  className="w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-950 placeholder:text-slate-500"
                />
              </div>
            ))}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-950">
                Unit *
              </label>
              <select
                name="unit"
                required
                className="w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-950"
              >
                <option>Piece</option>
                <option>Packet</option>
                <option>Box</option>
                <option>Ream</option>
                <option>Set</option>
                <option>Bottle</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-950">
                Price (₹) *
              </label>
              <input
                name="unit_price"
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="Enter price"
                className="w-full rounded-lg border border-slate-400 bg-white p-3 text-slate-950 placeholder:text-slate-500"
              />
            </div>

            <div className="md:col-span-2">
              <button className="rounded-lg bg-slate-950 px-6 py-3 font-semibold text-white hover:bg-slate-800">
                Add Product
              </button>
            </div>
          </form>
        </section>

        <section className="mt-8 rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-slate-950">
            Product Catalogue
          </h2>

          <ProductSearch products={products ?? []} />

          {error && (
            <p className="mt-4 text-red-700">
              Could not load products: {error.message}
            </p>
          )}
        </section>

      </div>
    </main>
  );
}
