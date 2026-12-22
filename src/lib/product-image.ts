import "server-only";

import { createClient } from "@/lib/supabase/server";
import { randomUUID } from "node:crypto";

const BUCKET = "product-images";
const MAX_SIZE = 2 * 1024 * 1024;

export async function uploadProductImage(
  formData: FormData
): Promise<string | null> {
  const file = formData.get("product_image");

  if (file === null || (file instanceof File && file.size === 0)) {
    return null;
  }

  if (!(file instanceof File)) {
    throw new Error("Invalid photograph.");
  }

  if (file.size > MAX_SIZE) {
    throw new Error("Photograph cannot exceed 2 MB.");
  }

  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extension = extensions[file.type];

  if (!extension) {
    throw new Error("Only JPG, PNG and WebP are allowed.");
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Please log in.");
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
    throw new Error("Unauthorized photograph upload.");
  }

  const bytes = new Uint8Array(
    await file.arrayBuffer()
  );

  const isJPEG =
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255;

  const isPNG =
    [137, 80, 78, 71, 13, 10, 26, 10].every(
      (value, index) => bytes[index] === value
    );

  const isWEBP =
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  const validSignature =
    (file.type === "image/jpeg" && isJPEG) ||
    (file.type === "image/png" && isPNG) ||
    (file.type === "image/webp" && isWEBP);

  if (!validSignature) {
    throw new Error("Invalid image file.");
  }

  const imagePath =
    `products/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(imagePath, bytes, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    if (error) {
  console.error("Supabase Storage upload error:", error);

  throw new Error(
    `Photograph upload failed: ${error.message}`
  );
}
  }

  return imagePath;
}

export async function getProductImageUrl(
  imagePath: string | null
): Promise<string | null> {
  if (!imagePath) {
    return null;
  }

  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(imagePath, 3600);

  if (error) {
    return null;
  }

  return data.signedUrl;
}