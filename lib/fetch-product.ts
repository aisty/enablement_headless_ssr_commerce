import { Product } from "@coveo/headless-react/ssr-commerce";
import { cache } from "react";
import { fetchCoveoStaticState } from "./fetch-coveo-static-state";

/**
 * This demo has no product database, so the PDP looks the product up through a Coveo search.
 * Querying the exact `ec_product_id` ranks that product first (usually it is the only result),
 * and we only accept an exact id match so a fuzzy hit is never shown as the wrong product.
 *
 * Returns `null` when the id is unknown or when Coveo can't be reached, so the page can render "Product not found".
 * Wrapped in React `cache` so `generateMetadata` and the page share one Coveo request per render.
 */
export const fetchProductById = cache(async (productId: string): Promise<Product | null> => {
  const id = productId.trim();
  if (!id) {
    return null;
  }

  try {
    const { staticState } = await fetchCoveoStaticState("searchEngineDefinition", {
      url: "/search",
      urlParameters: { q: id },
    });

    return staticState.controllers.productList.state.products.find((product) => product.ec_product_id === id) ?? null;
  } catch (error) {
    console.error(`Failed to fetch product "${id}" from Coveo:`, error);
    return null;
  }
});
