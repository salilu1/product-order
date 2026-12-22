"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  PlusCircle,
  Loader2,
  Package,
  Tag,
  DollarSign,
  Database,
} from "lucide-react";

export default function CreateProduct() {
  const router = useRouter();

  // State
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    [],
  );

  // Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("ACTIVE");

  // Image handling
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Fetch categories for the dropdown
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch("/api/admin/categories");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setCategories(data);
      } catch (error) {
        console.error("Category fetch error:", error);
      }
    }
    fetchCategories();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) return alert("Please select a category");

    setLoading(true);

    const formData = new FormData();
    formData.append("name", name);
    formData.append("description", description);
    formData.append("price", price);
    formData.append("stock", stock);
    formData.append("categoryId", categoryId);
    formData.append("status", status);
    if (imageFile) formData.append("image", imageFile);

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Creation failed");

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      alert("Failed to create product. Check if the image size is too large.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 min-h-screen">
      {/* Navigation */}
      <Link
        href="/admin/products"
        className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-6 font-semibold"
      >
        <ArrowLeft size={20} /> Back to Product List
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 p-8 text-white">
          <h1 className="text-3xl font-black flex items-center gap-3">
            <PlusCircle size={32} /> New Product
          </h1>
          <p className="text-blue-100 mt-1">
            Fill in the details to add a new item to your store.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Left Column: Basic Info */}
            <div className="space-y-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                  <Tag size={16} /> Product Name
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Wireless Headphones"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Description
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe the product features..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                    <DollarSign size={16} /> Price
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                    <Database size={16} /> Stock
                  </label>
                  <input
                    required
                    type="number"
                    placeholder="Quantity"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Category
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 appearance-none cursor-pointer"
                >
                  <option value="">Choose a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Column: Media & Status */}
            <div className="space-y-8">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 text-center lg:text-left">
                  Product Media
                </label>
                <div
                  className={`relative border-2 border-dashed border-slate-300 rounded-[2.5rem] p-8 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-all min-h-[320px] ${!previewUrl ? "cursor-pointer" : ""}`}
                >
                  {previewUrl ? (
                    <div className="relative w-full h-64 rounded-3xl overflow-hidden shadow-xl">
                      <Image
                        src={previewUrl}
                        alt="Preview"
                        fill
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUrl(null);
                          setImageFile(null);
                        }}
                        className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full shadow-lg hover:bg-red-600 transition-colors"
                      >
                        <ArrowLeft size={16} /> {/* Reuse as remove icon */}
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="bg-white p-5 rounded-full shadow-sm mx-auto w-fit mb-4">
                        <Upload size={40} className="text-blue-500" />
                      </div>
                      <p className="text-slate-600 font-bold">
                        Click to upload image
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        JPG, PNG or WEBP (max 2MB)
                      </p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleImageChange}
                    disabled={!!previewUrl}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3">
                  Initial Status
                </label>
                <div className="flex p-1 bg-slate-100 rounded-2xl">
                  {["ACTIVE", "ARCHIVED"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(opt)}
                      className={`flex-1 py-3 rounded-xl font-black text-xs tracking-widest transition-all ${
                        status === opt
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-end gap-4 border-t border-slate-100 pt-8">
            <Link
              href="/admin/products"
              className="w-full sm:w-auto text-center px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
            >
              Discard Draft
            </Link>
            <button
              disabled={loading}
              type="submit"
              className="w-full sm:w-auto flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-10 py-4 rounded-2xl font-black text-sm tracking-wide transition-all shadow-xl shadow-blue-100 active:scale-95"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Creating...
                </>
              ) : (
                <>
                  <PlusCircle size={20} />
                  Publish Product
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
