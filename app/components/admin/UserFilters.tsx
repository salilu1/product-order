"use client";

import { Search, Filter } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

export default function UserFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 1. Initialize local state with current URL value
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  // 2. Helper function to update the URL without losing other filters
  const updateURL = (search: string, role: string) => {
    const params = new URLSearchParams();

    if (search) params.set("q", search);
    if (role) params.set("role", role);

    router.push(`/admin/users?${params.toString()}`);
  };

  // 3. Debounce search: Update URL 300ms after user stops typing
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const currentRole = searchParams.get("role") || "";
      // Only update URL if the search term is actually different from what's in the URL
      if (searchTerm !== (searchParams.get("q") || "")) {
        updateURL(searchTerm, currentRole);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, searchParams]);

  // Handle dropdown change immediately
  const handleRoleChange = (val: string) => {
    updateURL(searchTerm, val);
  };

  // Clear all filters
  const handleClear = () => {
    setSearchTerm("");
    router.push("/admin/users");
  };

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row gap-4">
      {/* Search Input Area */}
      <div className="relative flex-1 group">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by email..."
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
        />
      </div>

      {/* Filter Options */}
      <div className="flex gap-2">
        <div className="relative flex-1 md:flex-none">
          <Filter
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            size={16}
          />
          <select
            value={searchParams.get("role") || ""}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="w-full md:w-[160px] pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium cursor-pointer appearance-none"
          >
            <option value="">All Roles</option>
            <option value="CUSTOMER">Customer</option>
            <option value="MERCHANT">Merchant</option>
            <option value="ADMIN">Admin</option>
          </select>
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

        {/* Reset Button */}
        {(searchTerm || searchParams.get("role")) && (
          <button
            onClick={handleClear}
            className="px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors whitespace-nowrap"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
