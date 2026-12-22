"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Upload, PlusCircle, Loader2, X } from "lucide-react";
import { PageHeader } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";

type CategoryOption = {
  id: string;
  name: string;
};

export default function NewMerchantProductPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "DRAFT" | "INACTIVE">("ACTIVE");

  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: CategoryOption[]) => setCategories(data))
      .catch(() => showError("Failed to load categories"));
  }, [showError]);

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []).slice(0, 8 - files.length);
    if (selected.length === 0) return;

    const nextFiles = [...files, ...selected].slice(0, 8);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  }

  function removeFile(index: number) {
    const nextFiles = files.filter((_, i) => i !== index);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) {
      showError("Please select a category");
      return;
    }
    if (files.length === 0) {
      showError("Please upload at least one product image");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      if (sku.trim()) formData.append("sku", sku.trim());
      formData.append("description", description);
      formData.append("price", price);
      if (discountPrice.trim()) formData.append("discountPrice", discountPrice);
      formData.append("stock", stock);
      formData.append("lowStockThreshold", lowStockThreshold);
      formData.append("categoryId", categoryId);
      formData.append("status", status);
      for (const file of files) {
        formData.append("images", file);
      }

      const res = await fetch("/api/merchant/products", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to create product");
      }

      success("Product created successfully");
      router.push("/merchant/products");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSubmitting(false);
    }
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
        eyebrow="New Listing"
        title="Add Product"
        description="Publish a new item to your store catalog. All prices are in ETB."
      />

      <form
        onSubmit={handleSubmit}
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
              placeholder="Ethiopian Yirgacheffe Coffee Beans (1kg)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="sku" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              SKU (Optional)
            </label>
            <input
              id="sku"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="COF-YIR-1KG"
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
            placeholder="Highlight materials, origin, dimensions, and key benefits..."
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
              placeholder="1200.00"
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
              placeholder="Optional"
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
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Status
            </span>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
              {(["ACTIVE", "DRAFT", "INACTIVE"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    status === opt
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Multi-image uploader */}
        <div className="space-y-3">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Product Images (up to 8 · JPEG, PNG, WEBP · max 5 MB each) *
          </span>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {previews.map((src, idx) => (
                <div
                  key={src}
                  className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                >
                  <Image src={src} alt={`Preview ${idx + 1}`} fill className="object-cover" />
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold">
                      Primary
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label="Remove image"
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {files.length < 8 && (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-6 bg-slate-50 hover:bg-slate-100 cursor-pointer transition">
              <Upload className="w-6 h-6 text-teal-700 mb-2" />
              <span className="text-sm font-bold text-slate-700">
                Click to upload product images
              </span>
              <span className="text-xs text-slate-500 mt-0.5">
                {8 - files.length} slot(s) remaining
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={handleFilesChange}
                className="hidden"
              />
            </label>
          )}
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
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlusCircle className="w-4 h-4" />
            )}
            {submitting ? "Publishing..." : "Publish Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
