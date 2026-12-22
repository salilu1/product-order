"use client";

import { Search, Filter, X } from "lucide-react";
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

  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  const updateFilters = (
    newSearch: string,
    newCategory: string,
    newStatus: string
  ) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set("q", newSearch.trim());
    if (newCategory) params.set("category", newCategory);
    if (newStatus) params.set("status", newStatus);
    const qs = params.toString();
    router.push(qs ? `/admin/products?${qs}` : "/admin/products");
  };

  useEffect(() => {
    const currentQ = searchParams.get("q") || "";
    if (searchTerm === currentQ) return;

    const timer = setTimeout(() => {
      updateFilters(
        searchTerm,
        searchParams.get("category") || "",
        searchParams.get("status") || ""
      );
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const currentCategory = searchParams.get("category") || "";
  const currentStatus = searchParams.get("status") || "";

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs mb-6 flex flex-col md:flex-row gap-3">
      <div className="relative flex-1">
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          size={16}
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search products by name or SKU..."
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600 focus:bg-white transition text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Filter
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            size={15}
          />
          <select
            value={currentCategory}
            onChange={(e) => updateFilters(searchTerm, e.target.value, currentStatus)}
            aria-label="Filter by category"
            className="pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <select
          value={currentStatus}
          onChange={(e) => updateFilters(searchTerm, currentCategory, e.target.value)}
          aria-label="Filter by status"
          className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="DRAFT">DRAFT</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>

        {(searchTerm || currentCategory || currentStatus) && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              router.push("/admin/products");
            }}
            className="inline-flex items-center gap-1 px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
