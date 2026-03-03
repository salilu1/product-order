"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Package,
  AlertCircle,
  ChevronRight,
  Filter,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string; // kept in type (API still returns it), but not displayed
  status: "active" | "inactive" | "draft";
};

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/catagories/");
        if (!res.ok)
          throw new Error("Unable to load categories. Please try again.");

        const data = await res.json();
        setCategories(data);
      } catch (err: unknown) {
        setError(
          err && typeof err === "object" && "message" in err
            ? (err as { message: string }).message
            : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    }
    loadCategories();
  }, []);

  // Only search by name now (slug is hidden)
  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (loading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="max-w-[1600px] mx-auto p-6 md:p-8">
        <div className="flex flex-col items-center justify-center min-h-[60vh] bg-red-50/50 rounded-2xl border border-red-100">
          <div className="p-5 bg-red-100 rounded-full text-red-600 mb-5">
            <AlertCircle size={40} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Error</h2>
          <p className="text-slate-600 text-center max-w-md mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all font-medium shadow-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-6 md:p-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-blue-600 font-medium bg-blue-50 w-fit px-3 py-1 rounded-full">
            <Package size={14} /> Admin Dashboard
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
            Categories
          </h1>
          <p className="text-slate-500 text-base">
            Manage and organize your product categories
          </p>
        </div>

        <Link
          href="/admin/catagories/create"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 active:scale-[0.98] font-medium whitespace-nowrap"
        >
          <Plus size={20} strokeWidth={2.5} />
          New Category
        </Link>
      </div>

      {/* Search + stats bar */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between bg-white p-4 rounded-2xl border shadow-sm">
        <div className="relative flex-1 min-w-0">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="search"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all text-slate-900 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 text-slate-600 text-sm font-medium bg-slate-50 rounded-xl border border-slate-100 whitespace-nowrap">
          <Filter size={16} />
          {filteredCategories.length}{" "}
          {filteredCategories.length === 1 ? "category" : "categories"}
        </div>
      </div>

      {/* Main content */}
      {filteredCategories.length === 0 ? (
        <EmptyState searchActive={!!searchTerm} />
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Category
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((category) => (
                  <tr
                    key={category.id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
                          {category.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {category.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <StatusBadge status={category.status} />
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/catagories/${category.id}`}
                          className="p-2.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit category"
                        >
                          <Edit3 size={19} />
                        </Link>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                "Delete this category? This action cannot be undone.",
                              )
                            ) {
                              // TODO: implement delete logic
                              alert("Delete not implemented yet");
                            }
                          }}
                          className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete category"
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Reusable components (unchanged) ────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const variants = {
    active: "bg-emerald-100 text-emerald-700 ring-emerald-600/20",
    inactive: "bg-slate-100 text-slate-600 ring-slate-600/20",
    draft: "bg-amber-100 text-amber-700 ring-amber-600/20",
  };

  const style =
    variants[status.toLowerCase() as keyof typeof variants] ||
    variants.inactive;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold ring-1 ring-inset ${style}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${status === "active" ? "bg-emerald-500" : "bg-current"}`}
      />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function EmptyState({ searchActive }: { searchActive: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 bg-slate-50/40 border-2 border-dashed border-slate-200 rounded-3xl text-center px-6">
      <div className="w-20 h-20 bg-white rounded-2xl shadow flex items-center justify-center mb-6 text-slate-300">
        {searchActive ? <Search size={40} /> : <Package size={40} />}
      </div>
      <h3 className="text-2xl font-bold text-slate-900 mb-3">
        {searchActive ? "No matching categories" : "No categories found"}
      </h3>
      <p className="text-slate-600 max-w-md leading-relaxed mb-8">
        {searchActive
          ? "Try adjusting your search terms or clear the filter."
          : "Create your first category to start organizing products."}
      </p>
      {!searchActive && (
        <Link
          href="/admin/catagories/create"
          className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow shadow-slate-200 font-medium"
        >
          <Plus size={18} />
          Create First Category
        </Link>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="max-w-[1600px] mx-auto p-6 md:p-8 space-y-10 animate-pulse">
      <div className="flex flex-col sm:flex-row justify-between gap-6">
        <div className="space-y-3">
          <div className="h-5 w-32 bg-slate-200 rounded" />
          <div className="h-10 w-64 bg-slate-200 rounded" />
        </div>
        <div className="h-12 w-48 bg-slate-200 rounded-xl" />
      </div>
      <div className="h-16 bg-slate-100 rounded-2xl" />
      <div className="h-[400px] bg-slate-50 rounded-2xl border" />
    </div>
  );
}
