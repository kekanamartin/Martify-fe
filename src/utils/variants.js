/** Finds the variant id for the option the shopper picked (products have one option group in the picker). */
export function variantIdFor(product, chosen) {
  const group = product?.variants?.[0];
  if (!group || !chosen) return null;
  return product.variantList?.find((v) => v.options?.[group.name] === chosen)?.id ?? null;
}
