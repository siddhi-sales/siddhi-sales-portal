
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { calculateGST } from "@/lib/gst-calculation";
import { uploadProductImage } from "@/lib/product-image";

async function verifyOwner() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    profile?.role !== "owner" ||
    !profile.is_active
  ) {
    redirect("/");
  }

  return supabase;
}

function productError(message: string): never {
  redirect(
    `/dashboard/products?error=${encodeURIComponent(message)}`
  );
}

function readProduct(formData: FormData) {
  const sku = String(
    formData.get("sku") ?? ""
  ).trim();

  const product_name = String(
    formData.get("product_name") ?? ""
  ).trim();

  const category = String(
    formData.get("category") ?? ""
  ).trim();

  const brand_name = String(
    formData.get("brand_name") ?? ""
  ).trim();

  const unit = String(
    formData.get("unit") ?? ""
  ).trim();

  const priceText = String(
    formData.get("entered_price") ?? ""
  ).trim();

  const gstText = String(
    formData.get("gst_rate") ?? ""
  ).trim();

  const pricingMode = String(
    formData.get("price_includes_gst") ?? ""
  );

  if (!sku || !product_name || !unit) {
    productError(
      "SKU, product name and unit are required."
    );
  }

  if (!/^\d+(\.\d{1,2})?$/.test(priceText)) {
    productError("Enter a valid product price.");
  }

  if (
    gstText !== "" &&
    !/^\d+(\.\d{1,2})?$/.test(gstText)
  ) {
    productError("Enter a valid GST percentage.");
  }

  if (
    pricingMode !== "true" &&
    pricingMode !== "false"
  ) {
    productError("Invalid pricing mode.");
  }

  const includesGST = pricingMode === "true";

  const gstRate =
    gstText === "" ? null : Number(gstText);

  let calculation;

  try {
    calculation = calculateGST(
      Number(priceText),
      gstRate,
      includesGST
    );
  } catch {
    productError("Invalid price or GST percentage.");
  }

  return {
    sku,
    product_name,
    category: category || null,
    brand_name: brand_name || null,
    unit,
    unit_price: calculation.finalPrice,
    base_price: calculation.basePrice,
    gst_rate: calculation.gstRate,
    gst_amount: calculation.gstAmount,
    price_includes_gst: includesGST,
  };
}

function refreshProductPages() {
  revalidatePath("/dashboard/products");
  revalidatePath("/office/products");
  revalidatePath("/office/orders");
}

async function savePhotograph(
  formData: FormData
): Promise<string | null> {
  try {
    return await uploadProductImage(formData);
  } catch (error) {
    console.error("Product photograph error:", error);

    productError(
      "Photograph upload failed. Check the file format and size, then try again."
    );
  }
}

export async function addProduct(
  formData: FormData
) {
  const supabase = await verifyOwner();
  const product = readProduct(formData);

  const {
    data: existing,
    error: lookupError,
  } = await supabase
    .from("products")
    .select("id")
    .eq("sku", product.sku)
    .maybeSingle();

  if (lookupError) {
    productError("Unable to check product SKU.");
  }

  if (existing) {
    productError(
      "This SKU already exists. Use a different SKU or edit the existing product."
    );
  }

  const imagePath = await savePhotograph(formData);

  const { error } = await supabase
    .from("products")
    .insert({
      ...product,
      image_path: imagePath,
      is_active: true,
    });

  if (error) {
    console.error("Product creation failed:", error);

    if (imagePath) {
      console.warn(
        "Photograph retained for safe cleanup:",
        imagePath
      );
    }

    if (error.code === "23505") {
      productError(
        "This SKU already exists. Please use a different SKU."
      );
    }

    productError(
      "Unable to confirm product creation. Check the catalogue before trying again."
    );
  }

  refreshProductPages();

  redirect(
    "/dashboard/products?success=Product%20added%20successfully"
  );
}

export async function updateProduct(
  formData: FormData
) {
  const supabase = await verifyOwner();

  const id = String(
    formData.get("id") ?? ""
  ).trim();

  if (!id) {
    productError("Product ID is missing.");
  }

  const product = readProduct(formData);

  const {
    data: existingProduct,
    error: lookupError,
  } = await supabase
    .from("products")
    .select("id, image_path, updated_at")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (lookupError || !existingProduct) {
    productError("Unable to find the active product.");
  }

  const {
    data: duplicate,
    error: duplicateError,
  } = await supabase
    .from("products")
    .select("id")
    .eq("sku", product.sku)
    .neq("id", id)
    .maybeSingle();

  if (duplicateError) {
    productError("Unable to verify product SKU.");
  }

  if (duplicate) {
    productError("This SKU already exists.");
  }

  const newImagePath = await savePhotograph(formData);

  const updates = {
    ...product,
    ...(newImagePath
      ? { image_path: newImagePath }
      : {}),
    updated_at: new Date().toISOString(),
  };

  let updateQuery = supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .eq("is_active", true);

  if (existingProduct.updated_at === null) {
    updateQuery = updateQuery.is("updated_at", null);
  } else {
    updateQuery = updateQuery.eq(
      "updated_at",
      existingProduct.updated_at
    );
  }

  const { data, error } = await updateQuery
    .select("id, image_path")
    .maybeSingle();

  if (error || !data) {
    console.error("Product update failed:", error);

    if (newImagePath) {
      console.warn(
        "New photograph retained for safe cleanup:",
        newImagePath
      );
    }

    if (error?.code === "23505") {
      productError("This SKU already exists.");
    }

    productError(
      "Unable to confirm the update. Refresh the catalogue and check the product before trying again."
    );
  }

  if (
    newImagePath &&
    existingProduct.image_path &&
    existingProduct.image_path !== newImagePath
  ) {
    console.info(
      "Previous photograph retained for safe cleanup:",
      existingProduct.image_path
    );
  }

  refreshProductPages();

  redirect(
    "/dashboard/products?success=Product%20updated%20successfully"
  );
}

export async function deactivateProduct(
  formData: FormData
) {
  const supabase = await verifyOwner();

  const id = String(
    formData.get("id") ?? ""
  ).trim();

  if (!id) {
    productError("Product ID is missing.");
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    productError("Unable to deactivate product.");
  }

  refreshProductPages();

  redirect(
    "/dashboard/products?success=Product%20deactivated%20successfully"
  );
}
