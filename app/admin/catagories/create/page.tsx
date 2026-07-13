"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, AlertCircle, Loader2, Info } from "lucide-react";

export default function CreateCategory() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slug, setSlug] = useState("");

  const router = useRouter();

  // Auto-generate slug preview for better UX
  useEffect(() => {
    setSlug(
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    );
  }, [name]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/admin/catagories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, status, slug }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to create category");
      }

      router.push("/admin/catagories");
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <button
          onClick={() => router.back()}
          className="group flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors text-sm font-medium"
        >
          <ArrowLeft
            size={18}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back to Categories
        </button>

        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Create Category
          </h1>
          <p className="text-slate-500 mt-1">
            Fill in the details below to add a new section to your store.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Form Area */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 space-y-6">
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 animate-in fade-in slide-in-from-top-2">
                  <AlertCircle size={20} className="flex-shrink-0" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              {/* Name Input */}
              <div className="space-y-2">
                <label
                  htmlFor="name"
                  className="text-sm font-semibold text-slate-700 ml-1"
                >
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="e.g., Summer Collection"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none text-slate-900"
                />
                {name && (
                  <p className="text-[12px] text-slate-400 ml-1 italic">
                    URL Preview: merkato.com/category/
                    <span className="text-blue-600 font-medium">
                      {slug || "..."}
                    </span>
                  </p>
                )}
              </div>

              {/* Description Input */}
              <div className="space-y-2">
                <label
                  htmlFor="description"
                  className="text-sm font-semibold text-slate-700 ml-1"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  placeholder="What kind of products belong here?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="w-full px-4 py-3.5 bg-slate-50 border-slate-700 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-800 transition-all outline-none resize-none"
                />
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Save size={20} />
                )}
                {isSubmitting ? "Saving..." : "Publish Category"}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 md:flex-none px-8 py-3.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* Sidebar / Settings Area */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Info size={18} className="text-blue-500" />
              Status & Visibility
            </h3>

            <div className="space-y-4">
              <div
                onClick={() => setStatus("ACTIVE")}
                className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
                  status === "ACTIVE"
                    ? "border-blue-600 bg-blue-50/50"
                    : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`font-bold text-sm ${status === "ACTIVE" ? "text-blue-700" : "text-slate-600"}`}
                  >
                    Active
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${status === "ACTIVE" ? "border-blue-600" : "border-slate-300"}`}
                  >
                    {status === "ACTIVE" && (
                      <div className="w-2 h-2 bg-blue-600 rounded-full" />
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Visible to customers and ready for products.
                </p>
              </div>

              <div
                onClick={() => setStatus("INACTIVE")}
                className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
                  status === "INACTIVE"
                    ? "border-slate-900 bg-slate-50"
                    : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`font-bold text-sm ${status === "INACTIVE" ? "text-slate-900" : "text-slate-600"}`}
                  >
                    Inactive
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${status === "INACTIVE" ? "border-slate-900" : "border-slate-300"}`}
                  >
                    {status === "INACTIVE" && (
                      <div className="w-2 h-2 bg-slate-900 rounded-full" />
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Hidden from the storefront. Good for drafts.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 bg-amber-50 rounded-2xl border border-amber-100">
            <h4 className="text-sm font-bold text-amber-800 mb-2">Pro Tip</h4>
            <p className="text-xs text-amber-700 leading-relaxed">
              Use descriptive names like &quot;Men&apos;s Running Shoes&quot;
              instead of just &quot;Shoes&quot; to help with your store&apos;s
              SEO ranking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
