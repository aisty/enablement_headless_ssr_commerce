"use client";

import Image, { ImageProps } from "next/image";
import { useEffect, useState } from "react";

// The product CDN (images.barca.group) can be unreachable, so a failed image falls back to a local sample.
// Image URLs contain the category path (".../Canoes & Kayaks/Kayaks/..."), which picks a matching sample.
const samplesByCategory: [pattern: RegExp, src: string][] = [
  [/kayak|canoe|paddle/i, "/sample-images/kayak.svg"],
  [/ski|board/i, "/sample-images/board.svg"],
  [/shoe|sandal/i, "/sample-images/shoe.svg"],
];
const defaultSample = "/sample-images/product.svg";

export function sampleImageFor(src: string | undefined): string {
  const path = src ? decodeURIComponent(src) : "";
  return samplesByCategory.find(([pattern]) => pattern.test(path))?.[1] ?? defaultSample;
}

type ProductImageProps = Omit<ImageProps, "src"> & { src: string | undefined };

/** `next/image` for product pictures, showing a sample image when the real one is missing or fails to load. */
export default function ProductImage({ src, alt, onError, ...props }: ProductImageProps) {
  const [failed, setFailed] = useState(!src);

  // Reset when the card is reused for another product.
  useEffect(() => setFailed(!src), [src]);

  if (failed) {
    // Local SVGs don't need the optimizer (which rejects SVG by default).
    return <Image {...props} src={sampleImageFor(src)} alt={alt} unoptimized />;
  }

  return (
    <Image
      {...props}
      src={src!}
      alt={alt}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}
