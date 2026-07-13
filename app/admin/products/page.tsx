import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { Plus, Edit, Package, CircleDot } from "lucide-react";
import ProductFilters from "../../components/admin/ProductFilters"; // Import the new component

interface PageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
  }>;
}

export default async function AdminProducts({ searchParams }: PageProps) {
  const auth = await requireAuth("ADMIN");
  if (auth instanceof Response) redirect("/login");

  const params = await searchParams;
  const q = params.q || "";
  const categoryId = params.category || "";

  const products = await prisma.product.findMany({
    where: {
      AND: [
        q ? { name: { contains: q, mode: "insensitive" as const } } : {},
        categoryId ? { categoryId: categoryId } : {},
      ],
    },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  //console.log("Fetched products:", products); // Debug log to check fetched products

  const categories = await prisma.category.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-screen bg-slate-50/30">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Products
          </h1>
          <p className="text-slate-500 font-medium">
            Manage your inventory and product listings.
          </p>
        </div>
        <Link
          href="/admin/products/create"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-blue-200 w-full md:w-auto justify-center"
        >
          <Plus size={20} />
          Create Product
        </Link>
      </div>

      {/* --- RENDER THE CLIENT COMPONENT HERE --- */}
      <ProductFilters categories={categories} />

      {/* --- TABLE CONTENT --- */}
      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm">
          <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="text-slate-300" size={40} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            No products found
          </h2>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200">
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                    Product
                  </th>
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                    Category
                  </th>
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                    Price
                  </th>
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                    Status
                  </th>
                  <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-blue-50/30 transition-colors group"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="relative h-12 w-12 rounded-lg overflow-hidden border border-slate-200 bg-white flex-shrink-0">
                          {p.imageUrl ? (
                            <Image
                              src={p.imageUrl}
                              alt={p.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <Package
                              className="m-auto text-slate-200 mt-3"
                              size={20}
                            />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {p.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            ID: {p.id.slice(-8)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md">
                        {p.category?.name || "None"}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-900">
                      ${Number(p.price).toFixed(2)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-sm font-bold ${p.stock < 10 ? "text-red-500" : "text-slate-700"}`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          p.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                            : "bg-slate-50 text-slate-500 border border-slate-200"
                        }`}
                      >
                        <CircleDot size={10} strokeWidth={3} />
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="inline-flex items-center gap-2 text-blue-600 hover:bg-blue-600 hover:text-white px-4 py-2 rounded-xl transition-all font-bold text-sm border border-blue-100"
                      >
                        <Edit size={16} />
                        <span className="hidden sm:inline">Edit</span>
                      </Link>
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
