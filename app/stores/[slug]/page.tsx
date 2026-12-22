import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { Store, MapPin, Mail, Phone, ArrowLeft, Package } from "lucide-react";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { CatalogFilters } from "@/components/store/CatalogFilters";
import { EmptyState } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    search?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    page?: string;
  }>;
};

export default async function PublicStorePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const store = await prisma.store.findFirst({
    where: {
      slug,
      status: "ACTIVE",
      merchantProfile: { status: "APPROVED" },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      contactEmail: true,
      contactPhone: true,
      city: true,
      address: true,
    },
  });

  if (!store) {
    notFound();
  }

  const currentPage = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const pageSize = 12;
  const search = sp.search?.trim() || undefined;
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const sort = sp.sort || "newest";

  const priceFilter: Prisma.DecimalFilter = {};
  if (minPrice !== undefined && Number.isFinite(minPrice) && minPrice >= 0) {
    priceFilter.gte = minPrice;
  }
  if (maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice >= 0) {
    priceFilter.lte = maxPrice;
  }

  const where: Prisma.productWhereInput = {
    storeId: store.id,
    status: "ACTIVE",
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(Object.keys(priceFilter).length > 0 && { price: priceFilter }),
  };

  let orderBy: Prisma.productOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  else if (sort === "price_desc") orderBy = { price: "desc" };
  else if (sort === "name_asc") orderBy = { name: "asc" };

  const [rawProducts, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
      orderBy,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  const products = rawProducts.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    discountPrice: p.discountPrice ? Number(p.discountPrice) : null,
    stock: p.stock,
    imageUrl: p.imageUrl,
    category: p.category,
    store: p.store,
  }));

  const lastPage = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to Marketplace
      </Link>

      {/* Store Banner Card */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <Store size={26} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {store.name}
            </h1>
            {store.description && (
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                {store.description}
              </p>
            )}
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500 font-medium pt-1">
              {store.city && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={13} /> {store.city}
                  {store.address ? ` · ${store.address}` : ""}
                </span>
              )}
              {store.contactEmail && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={13} /> {store.contactEmail}
                </span>
              )}
              {store.contactPhone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={13} /> {store.contactPhone}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-center shrink-0">
          <p className="text-2xl font-extrabold text-slate-900">{totalCount}</p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Active Products
          </p>
        </div>
      </section>

      <Suspense fallback={null}>
        <CatalogFilters categories={[]} showCategoryFilter={false} />
      </Suspense>

      {products.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title="No products in this store"
          description="This store has no matching active products right now."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((product) => (
            <StoreProductCard
              key={product.id}
              product={product}
              hideStoreLink
            />
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        lastPage={lastPage}
        buildHref={(pNum) => `/stores/${store.slug}?page=${pNum}`}
      />
    </div>
  );
}
