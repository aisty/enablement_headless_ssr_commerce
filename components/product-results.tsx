"use client";

import Link from "next/link";
import { useBreadcrumbManager, useSummary } from "@/lib/commerce-engine";
import ProductList from "./product-list";
import Sort from "./sort";
import Pagination from "./pagination";

/**
 * Result area shared by the search, listing and home pages: summary + sort, product grid and pagination,
 * or a "no results" / error panel in their place. Works on both search and listing engines; the query is only
 * present on the search summary state.
 */
export default function ProductResults() {
  const { state } = useSummary();
  const query = "query" in state ? state.query.trim() : "";

  if (state.hasError) {
    return <ErrorPanel />;
  }

  if (state.firstRequestExecuted && !state.hasProducts && !state.isLoading) {
    return <NoResults query={query} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ResultSummary
          first={state.firstProduct}
          last={state.lastProduct}
          total={state.totalNumberOfProducts}
          query={query}
        />
        <Sort />
      </div>
      <ProductList />
      <div className="flex justify-end">
        <Pagination />
      </div>
    </div>
  );
}

function ResultSummary({ first, last, total, query }: { first: number; last: number; total: number; query: string }) {
  const fmt = (n: number) => n.toLocaleString("en-US");
  return (
    <p className="text-sm text-gray-600" role="status" aria-live="polite">
      Showing{" "}
      <span className="font-semibold text-gray-900">
        {fmt(first)}–{fmt(last)}
      </span>{" "}
      of <span className="font-semibold text-gray-900">{fmt(total)}</span>{" "}
      {query ? (
        <>
          {total === 1 ? "result" : "results"} for <strong className="text-gray-900">{query}</strong>
        </>
      ) : total === 1 ? (
        "product"
      ) : (
        "products"
      )}
    </p>
  );
}

function NoResults({ query }: { query: string }) {
  const breadcrumbs = useBreadcrumbManager();
  const hasFilters = breadcrumbs.state.hasBreadcrumbs;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-8 text-center" role="status">
      <h3 className="text-xl font-semibold text-gray-900">
        {query ? (
          <>
            No results for <span className="text-indigo-600">&ldquo;{query}&rdquo;</span>
          </>
        ) : (
          "No products found"
        )}
      </h3>
      <p className="mt-2 text-sm text-gray-600">Here are a few things you can try:</p>
      <ul className="mx-auto mt-3 inline-block list-disc space-y-1 text-left text-sm text-gray-600">
        {query && <li>Check the spelling of your search.</li>}
        {query && <li>Use fewer or more general words.</li>}
        <li>Remove some of the filters you selected.</li>
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {hasFilters && (
          <button
            type="button"
            onClick={() => breadcrumbs.methods?.deselectAll()}
            disabled={!breadcrumbs.methods}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear filters
          </button>
        )}
        <Link
          href="/"
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to the home page
        </Link>
      </div>
    </div>
  );
}

function ErrorPanel() {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center" role="alert">
      <h3 className="text-xl font-semibold text-red-800">Something went wrong</h3>
      <p className="mt-2 text-sm text-red-700">
        We couldn&apos;t load products right now. Please try again in a moment.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
        >
          Back to the home page
        </Link>
      </div>
    </div>
  );
}
