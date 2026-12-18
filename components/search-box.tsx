"use client";

import { useInstantProducts, useRecentQueriesList, useStandaloneSearchBox } from "@/lib/commerce-engine";
import { useEffect, useState } from "react";
import InstantProducts from "./instant-product";
import { useRouter } from "next/navigation";

// The RecentQueriesList controller only keeps queries in memory, so we persist them in localStorage.
const RECENT_QUERIES_STORAGE_KEY = "coveo-recent-queries";

function readStoredQueries(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_QUERIES_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((q): q is string => typeof q === "string" && q.trim() !== "") : [];
  } catch {
    return [];
  }
}

function storeQueries(queries: string[]) {
  try {
    localStorage.setItem(RECENT_QUERIES_STORAGE_KEY, JSON.stringify(queries));
  } catch {
    // Storage may be unavailable (private mode, quota); the list then simply lasts for this page only.
  }
}

const searchUrl = (query: string) => `/search?q=${encodeURIComponent(query)}`;

export default function SearchBox() {
  const router = useRouter();
  const standaloneSearchBox = useStandaloneSearchBox();
  const instantProducts = useInstantProducts();
  const recentQueriesList = useRecentQueriesList();
  const recentQueries = recentQueriesList.state.queries;
  const recentQueriesMethods = recentQueriesList.methods;

  const [isInputFocused, setIsInputFocused] = useState(false);
  // True once the stored list has been loaded into the controller, so the empty initial list never overwrites it.
  const [recentQueriesLoaded, setRecentQueriesLoaded] = useState(false);

  // localStorage only exists in the browser. Read it after hydration (methods are undefined until then)
  // so the server render and the first client render match.
  useEffect(() => {
    if (!recentQueriesMethods || recentQueriesLoaded) return;
    const stored = readStoredQueries();
    // updateRecentQueries rejects an empty array.
    if (stored.length > 0) recentQueriesMethods.updateRecentQueries(stored);
    setRecentQueriesLoaded(true);
  }, [recentQueriesMethods, recentQueriesLoaded]);

  useEffect(() => {
    if (recentQueriesLoaded) storeQueries(recentQueries);
  }, [recentQueries, recentQueriesLoaded]);

  // Adds a query to the top of the list; the controller lowercases, dedupes and caps it at maxLength.
  // The standalone engine never runs a search on submit, so the controller does not record these by itself.
  const rememberQuery = (query: string) => {
    if (query.trim() === "" || !recentQueriesMethods) return;
    recentQueriesMethods.updateRecentQueries([query, ...recentQueries]);
  };

  useEffect(() => {
    if (standaloneSearchBox.state.redirectTo === "/search") {
      rememberQuery(standaloneSearchBox.state.value);
      router.push(searchUrl(standaloneSearchBox.state.value));
      standaloneSearchBox.methods?.afterRedirection();
    }
    // rememberQuery is recreated on every render; run only when a redirect is requested.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standaloneSearchBox.state.redirectTo, standaloneSearchBox.state.value, router, standaloneSearchBox.methods]);

  const onRecentQueryClick = (index: number) => {
    const query = recentQueries[index];
    // In the standalone engine, executeRecentQuery only runs a search inside the header engine: it does not
    // set redirectTo like submit() does, so we navigate to the search page ourselves. It also only moves the
    // query to the top once that search returns products, so we do it right away with rememberQuery.
    recentQueriesMethods?.executeRecentQuery(index);
    rememberQuery(query);
    standaloneSearchBox.methods?.updateText(query);
    router.push(searchUrl(query));
    handleBlur();
  };

  const onSearchBoxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    standaloneSearchBox.methods?.updateText(e.target.value);
    instantProducts.methods?.updateQuery(e.target.value);
  };

  const handleFocus = () => {
    setIsInputFocused(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      standaloneSearchBox.methods?.submit();
      handleBlur();
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      setIsInputFocused(false);
    }, 150);
  };

  return (
    <div className="flex flex-col relative">
      <div className="flex items-stretch w-full max-w-md">
        <input
          type="search"
          className="flex-1 bg-white border border-gray-200 border-r-0 px-4 py-2.5 rounded-l-lg rounded-r-none text-gray-900 placeholder-gray-500 shadow-sm transition-all duration-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-200 focus:outline-none"
          aria-label="searchbox"
          placeholder="Search products..."
          value={standaloneSearchBox.state.value}
          onChange={(e) => onSearchBoxInputChange(e)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        <button
          onClick={standaloneSearchBox.methods?.submit}
          className="bg-blue-600 text-white px-4 border border-blue-600 rounded-r-lg rounded-l-none transition-all duration-200 hover:bg-blue-700 hover:border-blue-700 flex items-center justify-center"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {isInputFocused && standaloneSearchBox.state.value === "" && recentQueries.length > 0 && (
        <div className="absolute top-full left-0 mt-2 w-full bg-white border border-gray-200 rounded-lg shadow-xl z-10 p-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-medium text-gray-500">Recent searches</h3>
            <button
              type="button"
              onClick={() => recentQueriesMethods?.clear()}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Clear
            </button>
          </div>
          <ul className="space-y-1">
            {recentQueries.map((query, index) => (
              <li
                key={query}
                onClick={() => onRecentQueryClick(index)}
                className="text-base text-gray-700 hover:text-blue-600 hover:bg-blue-50 p-2 rounded cursor-pointer"
              >
                {query}
              </li>
            ))}
          </ul>
        </div>
      )}

      {isInputFocused && standaloneSearchBox.state.value !== "" && standaloneSearchBox.state.suggestions.length > 0 && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-[200%] min-w-[800px] bg-white border border-gray-200 rounded-lg shadow-xl z-10">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 p-2">
            <div className="md:col-span-2 p-4 border-r border-gray-100">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Suggestions</h3>
              <ul className="space-y-1">
                {standaloneSearchBox.state.suggestions.map((suggestion, index) => (
                  <li
                    key={index}
                    onClick={() => standaloneSearchBox.methods?.selectSuggestion(suggestion.rawValue)}
                    dangerouslySetInnerHTML={{ __html: suggestion.highlightedValue }}
                    className="text-base text-gray-700 hover:text-blue-600 hover:bg-blue-50 p-2 rounded cursor-pointer"
                  ></li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-3 p-4">{instantProducts.state.products.length > 0 && <InstantProducts />}</div>
          </div>
        </div>
      )}
    </div>
  );
}
