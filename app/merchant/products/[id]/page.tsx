"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Save, Trash2, Upload, Loader2, History } from "lucide-react";
import { PageHeader, Skeleton } from "@/components/ui/Feedback";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type StockMovementRow = {
  id: string;
  type: string;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  reason: string | null;
  createdAt: string;
};

type CategoryOption = { id: string; name: string };

export default function EditMerchantProductPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error: showError } = useToast();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/merchant/products/${id}`).then((r) => {
        if (!r.ok) throw new Error("Product not found");
        return r.json();
      }),
      fetch("/api/categories").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([prod, cats]) => {
        setName(prod.name);
        setSku(prod.sku || "");
        setDescription(prod.description);
        setPrice(String(prod.price));
        setDiscountPrice(prod.discountPrice ? String(prod.discountPrice) : "");
        setStock(String(prod.stock));
        setLowStockThreshold(String(prod.lowStockThreshold ?? 5));
        setCategoryId(prod.categoryId);
        setStatus(prod.status);
        setPreviewUrl(prod.imageUrl);
        setMovements(prod.stockMovements || []);
        setCategories(cats);
      })
      .catch(() => showError("Failed to load product details"))
      .finally(() => setLoading(false));
  }, [id, showError]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("sku", sku);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("discountPrice", discountPrice);
      formData.append("stock", stock);
      formData.append("lowStockThreshold", lowStockThreshold);
      formData.append("categoryId", categoryId);
      formData.append("status", status);
      if (imageFile) formData.append("image", imageFile);

      const res = await fetch(`/api/merchant/products/${id}`, {
        method: "PUT",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Update failed");

      success("Product updated");
      router.push("/merchant/products");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/merchant/products/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Delete failed");

      success(data.message || "Product removed");
      router.push("/merchant/products");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/merchant/products"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to Products
      </Link>

      <PageHeader
        eyebrow="Edit Listing"
        title={name || "Edit Product"}
        actions={
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition"
          >
            <Trash2 size={14} /> Remove
          </button>
        }
      />

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Product Name *
            </label>
            <input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="sku" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              SKU
            </label>
            <input
              id="sku"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Description *
          </label>
          <textarea
            id="description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm resize-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="price" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Price (ETB) *
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="discountPrice" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Sale Price (ETB)
            </label>
            <input
              id="discountPrice"
              type="number"
              step="0.01"
              min="0.01"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="stock" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Stock Qty *
            </label>
            <input
              id="stock"
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="lowStockThreshold" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Low-Stock Alert
            </label>
            <input
              id="lowStockThreshold"
              type="number"
              min="0"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="categoryId" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Category *
            </label>
            <select
              id="categoryId"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium outline-none"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="status" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium outline-none"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="DRAFT">DRAFT</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
        </div>

        {/* Primary Image */}
        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Primary Product Image
          </span>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {previewUrl && (
              <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                <Image src={previewUrl} alt={name} fill className="object-cover" />
              </div>
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
              <Upload size={14} /> Replace Primary Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setImageFile(file);
                  if (file) setPreviewUrl(URL.createObjectURL(file));
                }}
              />
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
          <Link
            href="/merchant/products"
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>

      {/* Inventory History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-teal-700" />
          Inventory Movement History
        </h2>

        {movements.length === 0 ? (
          <p className="text-sm text-slate-500">No inventory movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-slate-400 uppercase font-bold">
                <tr>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Change</th>
                  <th className="py-2 pr-4">Stock</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4">
                      <Badge variant="neutral">{m.type}</Badge>
                    </td>
                    <td
                      className={`py-2.5 pr-4 font-bold ${
                        m.quantityChange > 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-700">
                      {m.previousStock} → {m.newStock}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{m.reason || "—"}</td>
                    <td className="py-2.5 text-slate-400">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        destructive
        title="Remove Product"
        description="Are you sure you want to remove this product? If it appears in historical orders, it will be safely archived."
        confirmLabel="Confirm"
      />
    </div>
  );
}
