"use client";

import { Search, Filter } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

interface Category {
  id: string;
  name: string;
}

export default function ProductFilters({
  categories,
}: {
  categories: Category[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Local state for the input to keep it responsive
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  // Update URL when search term or category changes
  const updateFilters = (newSearch: string, newCategory: string) => {
    const params = new URLSearchParams();

    if (newSearch) params.set("q", newSearch);
    if (newCategory) params.set("category", newCategory);

    router.push(`/admin/products?${params.toString()}`);
  };

  // Debounce search: waits 300ms after typing stops before refreshing the list
  // This makes the search feel "live" without crashing the server
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const currentCategory = searchParams.get("category") || "";
      updateFilters(searchTerm, currentCategory);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  const handleCategoryChange = (val: string) => {
    updateFilters(searchTerm, val);
  };

  const handleClear = () => {
    setSearchTerm("");
    router.push("/admin/products");
  };

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row gap-4">
      {/* Search Input */}
      <div className="relative flex-1 group">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search products by name..."
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
        />
      </div>

      <div className="flex gap-2">
        {/* Category Dropdown */}
        <div className="relative flex-1 md:flex-none">
          <Filter
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            size={18}
          />
          <select
            value={searchParams.get("category") || ""}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full md:w-[200px] pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none text-sm font-medium cursor-pointer"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {/* Custom Arrow Icon for Select */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
              <path
                d="M1 1L5 5L9 1"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Clear Button */}
        {(searchTerm || searchParams.get("category")) && (
          <button
            onClick={handleClear}
            className="px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
