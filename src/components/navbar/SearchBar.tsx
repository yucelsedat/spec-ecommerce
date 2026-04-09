"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDebounce } from "@/hooks/useDebounce";
import { useOutsideClick } from "@/hooks/useOutsideClick";

type SuggestionItem =
  | { kind: "product"; id: string; name: string; price: string; imageUrl: string }
  | { kind: "category"; id: string; name: string; slug: string; productCount: number };

interface SearchResponse {
  products: { id: string; name: string; price: string; imageUrl: string }[];
  categories: { id: string; name: string; slug: string; productCount: number }[];
}

export function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveSuggestionIndex(-1);
  }, []);

  useOutsideClick(containerRef, close);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Search failed");
        return res.json() as Promise<SearchResponse>;
      })
      .then((data) => {
        const items: SuggestionItem[] = [
          ...data.products.map((p) => ({ kind: "product" as const, ...p })),
          ...data.categories.map((c) => ({ kind: "category" as const, ...c })),
        ];
        setSuggestions(items);
        setIsOpen(true);
        setActiveSuggestionIndex(-1);
      })
      .catch(() => {
        setIsOpen(false);
      })
      .finally(() => setIsLoading(false));
  }, [debouncedQuery]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeSuggestionIndex >= 0) {
        navigateTo(suggestions[activeSuggestionIndex]);
      } else {
        router.push(`/search?q=${encodeURIComponent(query)}`);
        close();
      }
    } else if (e.key === "Escape") {
      close();
    }
  }

  function navigateTo(item: SuggestionItem) {
    if (item.kind === "product") {
      router.push(`/products/${item.id}`);
    } else {
      router.push(`/categories/${item.slug}`);
    }
    close();
    setQuery("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      close();
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search products & categories..."
          className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 pr-10 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          aria-label="Search"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls="search-suggestions"
          role="combobox"
        />
        {isLoading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <svg className="h-4 w-4 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          </span>
        )}
      </form>

      {isOpen && (
        <div
          id="search-suggestions"
          className="absolute left-0 top-full z-50 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg"
          role="listbox"
        >
          {suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              No results for &ldquo;{debouncedQuery}&rdquo;
            </div>
          ) : (
            <ul>
              {suggestions.map((item, idx) => (
                <li
                  key={item.kind === "product" ? `p-${item.id}` : `c-${item.id}`}
                  role="option"
                  aria-selected={idx === activeSuggestionIndex}
                  onClick={() => navigateTo(item)}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 ${
                    idx === activeSuggestionIndex ? "bg-blue-50" : ""
                  }`}
                >
                  {item.kind === "product" ? (
                    <>
                      <div className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded">
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500">${item.price}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded bg-gray-100 text-gray-500">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500">{item.productCount} products</p>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
