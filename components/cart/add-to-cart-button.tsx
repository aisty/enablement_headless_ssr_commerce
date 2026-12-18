"use client";

import { Product, ProductList, Recommendations } from "@coveo/headless-react/ssr-commerce";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useCart } from "@/lib/commerce-engine";
import { useMockServerCartService } from "../providers/server-cart-provider";
import { getEffectivePrice } from "@/lib/pricing";

export interface AddToCartButtonProps {
  product: Product;
  methods?: Omit<Recommendations, "state" | "subscribe"> | Omit<ProductList, "state" | "subscribe"> | undefined;
  /** "sm" (default) fits product cards; "lg" is the full-width call to action used on the PDP. */
  size?: "sm" | "lg";
}

const sizeClasses = {
  sm: {
    button:
      "py-0.5 px-2 text-xs bg-gray-100 border border-gray-300 text-gray-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 hover:shadow-md disabled:hover:bg-gray-100 disabled:hover:text-gray-700 disabled:hover:border-gray-300",
    icon: "h-4 w-4 mr-1",
    label: "Add",
  },
  lg: {
    button:
      "w-full justify-center py-3 px-6 text-base bg-blue-600 border border-blue-600 text-white hover:bg-blue-700 hover:shadow-md disabled:hover:bg-blue-600",
    icon: "h-6 w-6 mr-2",
    label: "Add to Cart",
  },
} as const;

export default function AddToCartButton({ product, methods, size = "sm" }: AddToCartButtonProps) {
  const classes = sizeClasses[size];
  const { addToCart, isLoading } = useMockServerCartService();
  const coveoHeadlessCart = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await addToCart(product);
      // Update Coveo Headless Cart internal state, and send an analytics event
      coveoHeadlessCart.methods?.updateItemQuantity({
        productId: (product.ec_product_id ?? product.permanentid)!,
        name: product.ec_name!,
        price: getEffectivePrice(product),
        quantity: 1,
      });

      // Recommendation and product-list cards both expose interactiveProduct; only call it when present.
      methods?.interactiveProduct({ options: { product } }).select();
    } catch (error) {
      console.error("Failed to add to cart:", error);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={isAdding || isLoading}
      aria-label="Add to cart"
      className={`${classes.button} font-medium rounded-md transition-all duration-200 ease-in-out flex items-center cursor-pointer transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
    >
      <ShoppingCartIcon className={classes.icon} />
      {isAdding ? "Adding..." : classes.label}
    </button>
  );
}
