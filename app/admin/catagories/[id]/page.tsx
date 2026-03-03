"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Trash2,
  AlertCircle,
  Loader2,
  Info,
  ChevronRight,
} from "lucide-react";

export default function EditCategory() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadCategory() {
      try {
        const res = await fetch(`/api/admin/catagories/${id}`);
        if (!res.ok) throw new Error("Category not found");

        const data = await res.json();
        setName(data.name);
        setDescription(data.description || "");
        setStatus(data.status);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (id) loadCategory();
  }, [id]);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/catagories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, status }),
      });

      if (!res.ok) throw new Error("Update failed");

      router.push("/admin/catagories");
      router.refresh();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure? This will permanently delete this category."))
      return;

    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      router.push("/admin/categories");
      router.refresh();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-slate-500 font-medium">
          Fetching category details...
        </p>
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <button
          onClick={() => router.push("/admin/categories")}
          className="group flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors text-sm font-medium"
        >
          <ArrowLeft
            size={18}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back to List
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Edit: <span className="text-blue-600">{name}</span>
            </h1>
            <p className="text-slate-500 mt-1 flex items-center gap-2 text-sm">
              ID:{" "}
              <code className="bg-slate-100 px-1 rounded text-[11px]">
                {id}
              </code>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleUpdate} className="space-y-6">
            <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 space-y-6">
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700">
                  <AlertCircle size={20} />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Category Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="w-full px-4 py-3.5 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-10 py-3.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-200 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <Save size={20} />
                )}
                {submitting ? "Saving Changes..." : "Update Category"}
              </button>
            </div>
          </form>

          {/* Danger Zone */}
          <div className="bg-red-50/50 rounded-2xl border border-red-100 p-6 md:p-8">
            <h3 className="text-red-800 font-bold flex items-center gap-2 mb-2">
              <AlertCircle size={18} /> Danger Zone
            </h3>
            <p className="text-sm text-red-600/80 mb-6 leading-relaxed">
              Deleting this category will remove it from the catalog. Products
              currently in this category may become &quot;uncategorized.&quot;
              This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-red-200 text-red-600 rounded-lg font-bold hover:bg-red-600 hover:text-white transition-all shadow-sm"
            >
              <Trash2 size={18} />
              Delete Category
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 border-b pb-4">
              <Info size={18} className="text-blue-500" />
              Settings
            </h3>

            <div className="space-y-4">
              {["ACTIVE", "INACTIVE"].map((opt) => (
                <div
                  key={opt}
                  onClick={() => setStatus(opt)}
                  className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
                    status === opt
                      ? "border-blue-600 bg-blue-50/50"
                      : "border-slate-100 bg-white hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-bold text-sm ${status === opt ? "text-blue-700" : "text-slate-600"}`}
                    >
                      {opt.charAt(0) + opt.slice(1).toLowerCase()}
                    </span>
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${status === opt ? "border-blue-600" : "border-slate-300"}`}
                    >
                      {status === opt && (
                        <div className="w-2 h-2 bg-blue-600 rounded-full" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-blue-50/50 rounded-2xl border border-blue-100">
            <h4 className="text-sm font-bold text-blue-900 mb-2">
              Editing Tip
            </h4>
            <p className="text-xs text-blue-700 leading-relaxed">
              If you&apos;re planning a seasonal update, set the category to{" "}
              <strong>Inactive</strong> while you update the products, then
              toggle it back to <strong>Active</strong> when ready.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
