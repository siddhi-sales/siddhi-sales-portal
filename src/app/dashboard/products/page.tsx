
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addProduct } from "./actions";
import ProductSearch from "./product-search";
import GSTPriceFields from "./gst-price-fields";
import ProductImageField from "./product-image-field";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    profile?.role !== "owner" ||
    profile.is_active !== true
  ) {
    redirect("/");
  }

  const { data: products, error } = await supabase
    .from("products")
    .select(`
      id,
      sku,
      product_name,
      category,
      brand_name,
      unit,
      unit_price,
      base_price,
      gst_rate,
      gst_amount,
      price_includes_gst,
      image_path
    `)
    .eq("is_active", true)
    .order("product_name");

  const imagePaths = [
    ...new Set(
      (products ?? [])
        .map((product) => product.image_path)
        .filter((path): path is string => Boolean(path))
    ),
  ];

  const imageUrls = new Map<string, string>();

  if (imagePaths.length > 0) {
    const { data: signedImages, error: imageError } =
      await supabase.storage
        .from("product-images")
        .createSignedUrls(imagePaths, 3600);

    if (imageError) {
      console.error(
        "Unable to load product photographs:",
        imageError.message
      );
    }

    for (const image of signedImages ?? []) {
      if (image.path && image.signedUrl) {
        imageUrls.set(image.path, image.signedUrl);
      }
    }
  }

  const catalogue = (products ?? []).map((product) => ({
    ...product,
    image_url: product.image_path
      ? imageUrls.get(product.image_path) ?? null
      : null,
  }));

  const inputClass =
    "w-full rounded-lg border border-slate-400 bg-white px-4 py-4 text-base text-slate-950 placeholder:text-slate-500";

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 lg:px-8">

      <div className="mx-auto w-full max-w-[1900px]">

        <Link
          href="/dashboard"
          className="text-base font-semibold text-blue-800"
        >
          &larr; Back to Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-slate-950">
          Products Management
        </h1>

        <p className="mt-2 text-base text-slate-700">
          Manage your stationery catalogue, brands,
          prices and GST.
        </p>

        {params.success && (
          <div className="mt-5 rounded-lg border border-green-300 bg-green-50 p-4 font-semibold text-green-800">
            {params.success}
          </div>
        )}

        {params.error && (
          <div className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 font-semibold text-red-800">
            {params.error}
          </div>
        )}

        <section className="mt-8 rounded-xl border border-slate-300 bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-2xl font-bold text-slate-950">
            Add New Product
          </h2>

          <form
            action={addProduct}
            className="grid gap-5 md:grid-cols-2"
          >

            {[
              {
                name: "sku",
                label: "SKU *",
                placeholder: "Example: PEN001",
              },
              {
                name: "product_name",
                label: "Product Name *",
                placeholder: "Example: Ball Pen",
              },
              {
                name: "category",
                label: "Category",
                placeholder: "Example: Writing",
              },
              {
                name: "brand_name",
                label: "Brand Name",
                placeholder: "Example: Cello",
              },
            ].map((field) => (
              <div key={field.name}>

                <label className="mb-2 block text-base font-semibold text-slate-950">
                  {field.label}
                </label>

                <input
                  name={field.name}
                  required={
                    field.name === "sku" ||
                    field.name === "product_name"
                  }
                  placeholder={field.placeholder}
                  className={inputClass}
                />

              </div>
            ))}

            <div className="md:col-span-2">

              <label className="mb-2 block text-base font-semibold text-slate-950">
                Unit *
              </label>

              <select
                name="unit"
                required
                className={inputClass}
              >
                <option>Piece</option>
                <option>Packet</option>
                <option>Box</option>
                <option>Ream</option>
                <option>Set</option>
                <option>Bottle</option>
                <option>Roll</option>
                <option>Dozen</option>
                <option>Bundle</option>
              </select>

            </div>

            <GSTPriceFields />

            <ProductImageField />

            <div className="md:col-span-2">

              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-8 py-4 text-base font-semibold text-white hover:bg-slate-800"
              >
                Add Product
              </button>

            </div>

          </form>
        </section>

        <section className="mt-8">

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
              Unable to load products. Please refresh.
            </div>
          ) : (
            <ProductSearch products={catalogue} />
          )}

        </section>

      </div>
    </main>
  );
}
