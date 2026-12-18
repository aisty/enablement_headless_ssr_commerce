type Priced = { ec_price?: number | null; ec_promo_price?: number | null };

/** A promo price only counts when it is set and lower than the regular price. */
export function hasPromoPrice(product: Priced): boolean {
  return product.ec_promo_price != null && product.ec_promo_price < (product.ec_price ?? 0);
}

/** The price the customer pays: the promo price when it applies, otherwise the regular price. */
export function getEffectivePrice(product: Priced): number {
  return hasPromoPrice(product) ? product.ec_promo_price! : (product.ec_price ?? 0);
}
