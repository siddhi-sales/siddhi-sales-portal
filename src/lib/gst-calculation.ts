export function calculateGST(
  enteredPrice: number,
  gstRate: number | null,
  includesGST: boolean
) {
  if (
    !Number.isFinite(enteredPrice) ||
    enteredPrice < 0 ||
    enteredPrice > 100000000
  ) {
    throw new Error("Invalid product price.");
  }

  if (
    gstRate !== null &&
    (!Number.isFinite(gstRate) ||
      gstRate < 0 ||
      gstRate > 100)
  ) {
    throw new Error("Invalid GST percentage.");
  }

  const round = (value: number) =>
    Math.round((value + Number.EPSILON) * 100) / 100;

  const price = round(enteredPrice);

  if (gstRate === null) {
    return {
      basePrice: null,
      gstRate: null,
      gstAmount: null,
      finalPrice: price,
    };
  }

  const rate = round(gstRate);

  if (includesGST) {
    const basePrice = round(
      price / (1 + rate / 100)
    );

    return {
      basePrice,
      gstRate: rate,
      gstAmount: round(price - basePrice),
      finalPrice: price,
    };
  }

  const basePrice = price;
  const gstAmount = round(
    basePrice * rate / 100
  );

  return {
    basePrice,
    gstRate: rate,
    gstAmount,
    finalPrice: round(basePrice + gstAmount),
  };
}