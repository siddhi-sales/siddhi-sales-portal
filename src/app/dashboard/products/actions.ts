
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function verifyOwner() {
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

  return supabase;
}

export async function addProduct(formData: FormData) {
  const supabase = await verifyOwner();

  const sku = String(formData.get("sku") ?? "").trim();
  const product_name = String(formData.get("product_name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const brand_name = String(formData.get("brand_name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const priceText = String(formData.get("unit_price") ?? "").trim();
  const unit_price = Number(priceText);

  if (
    !sku ||
    !product_name ||
    !unit ||
    !priceText ||
    !Number.isFinite(unit_price) ||
    unit_price < 0
  ) {
    redirect("/dashboard/products?error=Invalid%20product%20details");
  }

  const { error } = await supabase.from("products").insert({
    sku,
    product_name,
    category: category || null,
    brand_name: brand_name || null,
    unit,
    unit_price,
  });

  if (error) {
    redirect("/dashboard/products?error=" + encodeURIComponent(error.message));
  }

  redirect("/dashboard/products?success=Product%20added");
}

export async function updateProduct(formData: FormData) {
  const supabase = await verifyOwner();

  const id = String(formData.get("id") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const product_name = String(formData.get("product_name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const brand_name = String(formData.get("brand_name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const priceText = String(formData.get("unit_price") ?? "").trim();
  const unit_price = Number(priceText);

  if (
    !id ||
    !sku ||
    !product_name ||
    !unit ||
    !priceText ||
    !Number.isFinite(unit_price) ||
    unit_price < 0
  ) {
    redirect("/dashboard/products?error=Invalid%20product%20details");
  }

  const { error } = await supabase
    .from("products")
    .update({
      sku,
      product_name,
      category: category || null,
      brand_name: brand_name || null,
      unit,
      unit_price,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    redirect("/dashboard/products?error=" + encodeURIComponent(error.message));
  }

  redirect("/dashboard/products?success=Product%20updated");
}

export async function deactivateProduct(formData: FormData) {
  const supabase = await verifyOwner();

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect("/dashboard/products?error=Invalid%20product");
  }

  const { error } = await supabase
    .from("products")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    redirect("/dashboard/products?error=" + encodeURIComponent(error.message));
  }

  redirect("/dashboard/products?success=Product%20deactivated");
}
