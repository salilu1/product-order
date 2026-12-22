"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal, X, Loader2 } from "lucide-react";

type CategoryOption = {
  id: string;
  name: string;
};

export function CatalogFilters({
  categories,
  showCategoryFilter = true,
}: {
  categories: CategoryOption[];
  showCategoryFilter?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const currentCategory = searchParams.get("categoryId") || "";
  const currentSort = searchParams.get("sort") || "newest";

  /**
   * Updates URL search parameters with `scroll: false` so category switches,
   * sorting, and price filters never jump the page back to the top.
   */
  function applyParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    for (const [key, val] of Object.entries(updates)) {
      if (val && val.trim() !== "") params.set(key, val.trim());
      else params.delete(key);
    }

    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyParams({ search, minPrice, maxPrice });
    setMobileDrawerOpen(false);
  }

  function handleClearAll() {
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setMobileDrawerOpen(false);
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  const hasActiveFilters = Boolean(
    searchParams.get("search") ||
      searchParams.get("categoryId") ||
      searchParams.get("minPrice") ||
      searchParams.get("maxPrice") ||
      (searchParams.get("sort") && searchParams.get("sort") !== "newest")
  );

  return (
    <div className="space-y-4">
      {/* Main Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row gap-3"
        >
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands, or keywords..."
              aria-label="Search products"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          {/* Desktop Price + Sort Controls */}
          <div className="hidden md:flex items-center gap-2.5">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ETB"
              aria-label="Minimum price in ETB"
              className="w-28 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
            <span className="text-slate-400 text-xs font-bold">–</span>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ETB"
              aria-label="Maximum price in ETB"
              className="w-28 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />

            <select
              value={currentSort}
              onChange={(e) => applyParams({ sort: e.target.value })}
              aria-label="Sort products"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
            >
              {isPending && <Loader2 size={14} className="animate-spin" />}
              Apply
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>

          {/* Mobile Search & Drawer Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
            >
              {isPending && <Loader2 size={14} className="animate-spin" />}
              Search
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700"
            >
              <SlidersHorizontal size={15} />
              Filters
            </button>
          </div>
        </form>

        {/* Category Pills (scroll=false via router.replace) */}
        {showCategoryFilter && categories.length > 0 && (
          <div
            role="tablist"
            aria-label="Product categories"
            className="flex items-center gap-2 pt-2 border-t border-slate-100 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!currentCategory}
              onClick={() => applyParams({ categoryId: null })}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                !currentCategory
                  ? "bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = currentCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyParams({ categoryId: cat.id })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                    active
                      ? "bg-teal-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
            {isPending && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 ml-auto shrink-0">
                <Loader2 size={13} className="animate-spin" />
                Updating...
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mobile Filter Drawer (preserves underlying scroll position) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-900/50 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white h-full p-6 flex flex-col justify-between shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  Filter & Sort
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="mobile-sort"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Sort By
                </label>
                <select
                  id="mobile-sort"
                  value={currentSort}
                  onChange={(e) => {
                    applyParams({ sort: e.target.value });
                    setMobileDrawerOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 outline-none"
                >
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Price Range (ETB)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min"
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max"
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  applyParams({ search, minPrice, maxPrice });
                  setMobileDrawerOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
