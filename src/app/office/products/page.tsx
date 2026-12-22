
import Link from "next/link";
import { Suspense } from "react";
import { requireOfficeUser } from "@/lib/office-auth";
import OfficeProductSearch from "./product-search";

async function OfficeProductsContent() {
  const { supabase } = await requireOfficeUser();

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
        "Product photograph loading failed:",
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

  return (
    <main className="mx-auto w-full max-w-[1800px] px-4 py-8 lg:px-8">

      <div className="mb-8">

        <Link
          href="/office"
          className="mb-5 inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-100"
        >
          &larr; Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Product Catalogue
            </h1>

            <p className="mt-2 text-base text-slate-600">
              Browse available products, photographs and prices.
            </p>
          </div>

          <Link
            href="/office/orders"
            className="rounded-xl bg-blue-600 px-6 py-4 text-base font-semibold text-white hover:bg-blue-700"
          >
            Place an Order &rarr;
          </Link>

        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          Unable to load products. Please refresh the page.
        </div>
      ) : (
        <OfficeProductSearch products={catalogue} />
      )}

    </main>
  );
}

export default function OfficeProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-slate-600">
          Loading product catalogue...
        </div>
      }
    >
      <OfficeProductsContent />
    </Suspense>
  );
}
