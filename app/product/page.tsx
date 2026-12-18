import type { Metadata } from "next";
import { Suspense } from "react";
import ProductImage from "@/components/product-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/cart/add-to-cart-button";
import ProductView from "@/components/product-view";
import { StandaloneProvider } from "@/components/providers/providers";
import RecommendationSlots from "@/components/recommendations/recommendation-slots";
import { defaultContext } from "@/lib/commerce-engine-config";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { fetchProductById } from "@/lib/fetch-product";
import { getEffectivePrice, hasPromoPrice } from "@/lib/pricing";
import { sanitizeProductHtml } from "@/lib/sanitize-html";

type ProductPageProps = {
  searchParams: { [key: string]: string | string[] | undefined };
};

// Only `id` is trusted: `name` and `price` in the URL are ignored, the details always come from Coveo.
function getProductId(searchParams: ProductPageProps["searchParams"]): string {
  const id = searchParams.id;
  return (Array.isArray(id) ? id[0] : id)?.trim() ?? "";
}

const priceFormatter = new Intl.NumberFormat(`${defaultContext.language}-${defaultContext.country}`, {
  style: "currency",
  currency: defaultContext.currency,
});

// `ec_category` lists every level of the path ("A", "A|B", "A|B|C"); the deepest one holds the full breadcrumb.
function getCategoryPath(categories: string[] | undefined): string[] {
  const deepest = (categories ?? []).reduce(
    (longest, category) => (category.split("|").length > longest.split("|").length ? category : longest),
    "",
  );
  return deepest ? deepest.split("|").map((level) => level.trim()) : [];
}

export async function generateMetadata({ searchParams }: ProductPageProps): Promise<Metadata> {
  const product = await fetchProductById(getProductId(searchParams));
  return { title: product?.ec_name ?? "Product not found" };
}

export default async function ProductPage({ searchParams }: ProductPageProps) {
  const productId = getProductId(searchParams);

  // The product lookup and the engine state for the client-side controllers are independent, so fetch both at once.
  const [product, { navigatorContext, staticState }] = await Promise.all([
    fetchProductById(productId),
    fetchCoveoStaticState("standaloneEngineDefinition", { url: "/product" }),
  ]);

  if (!product) {
    notFound();
  }

  const name = product.ec_name ?? productId;
  const price = product.ec_price ?? 0;
  const hasPromo = hasPromoPrice(product);
  const finalPrice = getEffectivePrice(product);
  const image = product.ec_images?.[0];
  const categoryPath = getCategoryPath(product.ec_category);

  const productKey = product.ec_product_id ?? productId;

  return (
    <>
      <StandaloneProvider navigatorContext={navigatorContext.marshal} staticState={staticState}>
        <ProductView productId={productKey} name={name} price={finalPrice} />

        <div className="max-w-6xl mx-auto">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-600">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>
                <Link href="/" className="text-blue-600 hover:underline">
                  Home
                </Link>
              </li>
              {categoryPath.map((level, index) => (
                <li key={`${index}-${level}`} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  <span>{level}</span>
                </li>
              ))}
              <li className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="font-medium text-gray-900">
                  {name}
                </span>
              </li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
            <div className="flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-6">
              <ProductImage
                src={image}
                alt={name}
                width={600}
                height={600}
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="h-auto max-h-[500px] w-full object-contain"
              />
            </div>

            <div className="flex flex-col">
              {product.ec_brand && (
                <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-500">{product.ec_brand}</p>
              )}
              <h1 className="mb-4 text-3xl font-bold text-gray-900">{name}</h1>

              <div className="mb-6 flex items-baseline gap-3">
                <span className={`text-3xl font-bold ${hasPromo ? "text-red-600" : "text-blue-900"}`}>
                  {priceFormatter.format(finalPrice)}
                </span>
                {hasPromo && (
                  <s className="text-lg text-gray-500">
                    <span className="sr-only">Regular price: </span>
                    {priceFormatter.format(price)}
                  </s>
                )}
              </div>

              <div className="mb-8 max-w-sm">
                <AddToCartButton product={product} size="lg" />
              </div>

              {product.ec_description && (
                <section className="border-t border-gray-200 pt-6">
                  <h2 className="mb-2 text-lg font-semibold text-gray-900">Description</h2>
                  <div
                    className="product-description leading-relaxed text-gray-700"
                    dangerouslySetInnerHTML={{ __html: sanitizeProductHtml(product.ec_description) }}
                  />
                </section>
              )}

              <p className="mt-6 text-xs text-gray-400">Product ID: {product.ec_product_id}</p>
            </div>
          </div>
        </div>
      </StandaloneProvider>

      {/* Seeded by the product being viewed. Streams in after the details; renders nothing if the slot is empty.
          Keyed by product so navigating PDP -> PDP remounts the provider instead of showing the previous product's recs. */}
      <div className="max-w-6xl mx-auto mt-12">
        <Suspense fallback={null}>
          <RecommendationSlots key={productKey} slots={["viewedTogetherPdp"]} url="/product" productId={productKey} />
        </Suspense>
      </div>
    </>
  );
}

export const dynamic = "force-dynamic";
