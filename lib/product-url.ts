import { Product } from "@coveo/headless-react/ssr-commerce";

/**
 * Builds the PDP link for a product. URLSearchParams encodes every value, so names containing `&`, `#`, `+` or `?`
 * don't break the query string. The PDP only needs `id`; `name` and `price` are kept to make the URL readable.
 */
export function productUrl(product: Pick<Product, "ec_product_id" | "permanentid" | "ec_name" | "ec_price">): string {
  const params = new URLSearchParams({ id: product.ec_product_id ?? product.permanentid });
  if (product.ec_name) params.set("name", product.ec_name);
  if (product.ec_price != null) params.set("price", String(product.ec_price));
  return `/product?${params.toString()}`;
}
