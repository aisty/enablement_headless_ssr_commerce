"use client";

import { useProductView } from "@/lib/commerce-engine";
import { Product } from "@coveo/relay-event-types";
import { useEffect, useRef } from "react";

export default function ProductView(product: Product) {
  const productView = useProductView();
  const emittedForProductId = useRef<string | null>(null);

  useEffect(() => {
    // `methods` is undefined until the StandaloneProvider has hydrated, so only mark the event as sent once it really
    // was. (Today the provider remounts its children on hydration, but this doesn't rely on that.) The ref keeps it
    // to one event per product, even when React re-runs the effect (Strict Mode, re-renders).
    if (!productView.methods || emittedForProductId.current === product.productId) {
      return;
    }
    productView.methods.view(product);
    emittedForProductId.current = product.productId;
  }, [productView.methods, product]);

  return null;
}
