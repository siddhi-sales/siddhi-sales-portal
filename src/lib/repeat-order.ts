import "server-only";

import { requireOfficeUser } from "@/lib/office-auth";

export type RepeatOrderData = {
  orderNumber: string;
  quantities: Record<string, number>;
  unavailableProducts: string[];
};

export async function getRepeatOrder(
  orderId: string
): Promise<RepeatOrderData> {
  const { supabase, branch } = await requireOfficeUser();

  const validId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!validId.test(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const { data: order, error: orderError } =
    await supabase
      .from("orders")
      .select("id, order_number")
      .eq("id", orderId)
      .eq("location_id", branch.id)
      .single();

  if (orderError || !order) {
    throw new Error(
      "This order is unavailable or access is denied."
    );
  }

  const { data: items, error: itemsError } =
    await supabase
      .from("order_items")
      .select("product_id, product_name, quantity")
      .eq("order_id", order.id);

  if (itemsError || !items || items.length === 0) {
    throw new Error(
      "Unable to retrieve previous order products."
    );
  }

  const productIds = [
    ...new Set(
      items
        .map((item) => item.product_id)
        .filter(Boolean)
    ),
  ];

  const activeProductIds = new Set<string>();

  for (let i = 0; i < productIds.length; i += 100) {
    const batch = productIds.slice(i, i + 100);

    const { data: activeProducts, error: productError } =
      await supabase
        .from("products")
        .select("id")
        .in("id", batch)
        .eq("is_active", true);

    if (productError) {
      throw new Error(
        "Unable to verify product availability."
      );
    }

    for (const product of activeProducts || []) {
      activeProductIds.add(product.id);
    }
  }

  const quantities: Record<string, number> = {};

  const unavailableProducts = new Set<string>();

  for (const item of items) {
    if (
      !item.product_id ||
      !activeProductIds.has(item.product_id)
    ) {
      unavailableProducts.add(item.product_name);
      continue;
    }

    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      throw new Error(
        "The previous order contains an invalid quantity."
      );
    }

    const combinedQuantity =
      (quantities[item.product_id] || 0) + quantity;

    if (combinedQuantity > 2147483647) {
      throw new Error(
        "The previous order quantity exceeds the supported limit."
      );
    }

    quantities[item.product_id] = combinedQuantity;
  }

  return {
    orderNumber: order.order_number,
    quantities,
    unavailableProducts: [...unavailableProducts],
  };
}