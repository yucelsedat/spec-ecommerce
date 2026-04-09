"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useOutsideClick } from "@/hooks/useOutsideClick";

interface Category {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export function CategoriesMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback(() => setIsOpen(false), []);

  useOutsideClick(containerRef, close);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<Category[]>;
      })
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  function handleMouseEnter() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsOpen(true);
  }

  function handleMouseLeave() {
    closeTimerRef.current = setTimeout(() => setIsOpen(false), 150);
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-gray-900"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        Categories
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border border-gray-200 bg-white shadow-lg">
          {categories.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">No categories yet</div>
          ) : (
            <ul
              className={categories.length > 10 ? "max-h-72 overflow-y-auto" : ""}
              role="menu"
            >
              {categories.map((cat) => (
                <li key={cat.id} role="menuitem">
                  <Link
                    href={`/categories/${cat.slug}`}
                    onClick={close}
                    className="flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <span>{cat.name}</span>
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                      {cat.productCount}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
