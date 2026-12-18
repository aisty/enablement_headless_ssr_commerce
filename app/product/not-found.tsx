import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="mb-3 text-3xl font-bold text-gray-900">Product not found</h1>
      <p className="mb-8 text-gray-600">
        We couldn&apos;t find the product you&apos;re looking for. It may have been removed, or the link may be
        incorrect.
      </p>
      <Link
        href="/"
        className="inline-block rounded-md bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700"
      >
        Back to the store
      </Link>
    </div>
  );
}
