import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import { formatCurrency } from "@/lib/format";
import type { Prisma } from "@prisma/client";
import { Package, Edit3, Store, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, EmptyState } from "@/components/ui/Feedback";
import ProductFilters from "../../components/admin/ProductFilters";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminProducts({ searchParams }: PageProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) redirect("/login");

  const params = await searchParams;
  const q = params.q?.trim() || "";
  const categoryId = params.category || "";
  const status = params.status || "";
  const currentPage = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const pageSize = 15;

  const validStatuses = ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"];
  const where: Prisma.productWhereInput = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(status && validStatuses.includes(status)
      ? { status: status as "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED" }
      : {}),
  };

  const [products, totalCount, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    sp.set("page", String(p));
    if (q) sp.set("q", q);
    if (categoryId) sp.set("category", categoryId);
    if (status) sp.set("status", status);
    return `/admin/products?${sp.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog Supervision"
        title="Marketplace Products"
        description={`${totalCount} product(s) across all merchant stores`}
      />

      <ProductFilters categories={categories} />

      {products.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title="No products found"
          description="Try clearing your search or status filters."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Store</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          {p.imageUrl && (
                            <Image
                              src={p.imageUrl}
                              alt={p.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate max-w-[200px]">
                            {p.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            {p.sku || p.id.slice(-8)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Store size={13} className="text-teal-700" />
                        {p.store.name}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {p.category.name}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {formatCurrency(
                        p.discountPrice ? Number(p.discountPrice) : Number(p.price)
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-bold ${
                          p.stock <= p.lowStockThreshold
                            ? "text-rose-600"
                            : "text-slate-700"
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadgeVariant(p.status)}>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-teal-700 hover:bg-teal-50 transition"
                      >
                        <Edit3 size={14} /> Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Link
                  href={pageHref(Math.max(1, currentPage - 1))}
                  className={`p-1.5 rounded-lg border border-slate-200 ${
                    currentPage <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ChevronLeft size={16} />
                </Link>
                <Link
                  href={pageHref(Math.min(totalPages, currentPage + 1))}
                  className={`p-1.5 rounded-lg border border-slate-200 ${
                    currentPage >= totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ChevronRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
