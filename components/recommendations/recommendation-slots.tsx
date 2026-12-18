import { RecommendationProvider } from "@/components/providers/providers";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { isSlotConfigured, RecommendationSlot } from "@/lib/recommendations";
import RecommendationCarousel from "./recommendation-carousel";

// Server component: fetches the given slots and renders a carousel for each, in order.
// Usage: <RecommendationSlots slots={["alsoBoughtCart"]} url="/cart" />
// On a product page, pass `productId` so product-seeded strategies (e.g. "viewed together") use the current product:
//   <RecommendationSlots slots={["viewedTogetherPdp"]} url="/product" productId={product.ec_product_id} />
export default async function RecommendationSlots({
  slots,
  url,
  productId,
}: {
  slots: RecommendationSlot[];
  url?: string;
  productId?: string;
}) {
  // Slots without a slot ID in .env have no controller, so skip them rather than crash the page.
  const configuredSlots = slots.filter(isSlotConfigured);
  if (configuredSlots.length === 0) return null;

  const { staticState, navigatorContext } = await fetchCoveoStaticState("recommendationEngineDefinition", {
    recommendationsSlots: configuredSlots,
    url,
    productId,
  });

  return (
    <RecommendationProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      {configuredSlots.map((slot) => (
        <RecommendationCarousel key={slot} slot={slot} />
      ))}
    </RecommendationProvider>
  );
}
