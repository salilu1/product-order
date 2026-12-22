import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  Store,
  ArrowRight,
  Sparkles,
  PackageSearch,
  ShieldCheck,
  Truck,
  Tag,
} from "lucide-react";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { CatalogFilters } from "@/components/store/CatalogFilters";
import { EmptyState } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";

type SearchParams = Promise<{
  search?: string;
  categoryId?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: string;
}>;

export default async function HomePage(props: { searchParams: SearchParams }) {
  const sp = await props.searchParams;
  const currentPage = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const pageSize = 12;

  const search = sp.search?.trim() || undefined;
  const categoryId = sp.categoryId || undefined;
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
    status: "ACTIVE",
    store: {
      status: "ACTIVE",
      merchantProfile: { status: "APPROVED" },
    },
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(Object.keys(priceFilter).length > 0 && { price: priceFilter }),
  };

  let orderBy: Prisma.productOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  else if (sort === "price_desc") orderBy = { price: "desc" };
  else if (sort === "name_asc") orderBy = { name: "asc" };

  const [rawProducts, totalCount, categories, featuredStores, dealProducts] =
    await Promise.all([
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
      prisma.category.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.store.findMany({
        where: {
          status: "ACTIVE",
          merchantProfile: { status: "APPROVED" },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          _count: {
            select: { products: { where: { status: "ACTIVE" } } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.product.findMany({
        where: {
          status: "ACTIVE",
          discountPrice: { not: null },
          store: { status: "ACTIVE", merchantProfile: { status: "APPROVED" } },
        },
        include: {
          category: { select: { id: true, name: true } },
          store: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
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

  const deals = dealProducts.map((p) => ({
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

  const buildPageHref = (pageNum: number) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNum));
    if (search) params.set("search", search);
    if (categoryId) params.set("categoryId", categoryId);
    if (sp.minPrice) params.set("minPrice", sp.minPrice);
    if (sp.maxPrice) params.set("maxPrice", sp.maxPrice);
    if (sort && sort !== "newest") params.set("sort", sort);
    return `/?${params.toString()}`;
  };

  const hasFilters = Boolean(
    search || categoryId || sp.minPrice || sp.maxPrice || (sort && sort !== "newest")
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-12">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-slate-900 text-white p-7 sm:p-12 relative overflow-hidden">
        <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles size={13} />
              Multi-Vendor Marketplace · ETB
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              One Cart, Many Verified Ethiopian Stores.
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
              Discover products from independent local merchants, combine items
              from multiple stores in one shopping cart, and pay securely in ETB
              through Chapa.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold transition"
              >
                Shop Catalog <ArrowRight size={16} />
              </a>
              <Link
                href="/merchant/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold transition"
              >
                <Store size={16} /> Sell on Merkato
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <ShieldCheck size={20} className="text-teal-400 shrink-0" />
              <div>
                <p className="text-xs font-bold">Chapa Verified</p>
                <p className="text-[11px] text-slate-400">
                  Telebirr, CBEBirr & cards
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Store size={20} className="text-teal-400 shrink-0" />
              <div>
                <p className="text-xs font-bold">Approved Merchants</p>
                <p className="text-[11px] text-slate-400">
                  Direct from independent stores
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Truck size={20} className="text-teal-400 shrink-0" />
              <div>
                <p className="text-xs font-bold">Per-Store Tracking</p>
                <p className="text-[11px] text-slate-400">
                  Live fulfillment updates
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />
      </section>

      {/* Featured Deals (when available and not actively filtering) */}
      {!hasFilters && deals.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-600 flex items-center gap-1">
                <Tag size={12} /> Special Offers
              </p>
              <h2 className="text-xl font-extrabold text-slate-900">
                Featured Deals
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {deals.map((product) => (
              <StoreProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Stores */}
      {featuredStores.length > 0 && (
        <section className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
              Verified Merchants
            </p>
            <h2 className="text-xl font-extrabold text-slate-900">
              Featured Stores
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredStores.map((st) => (
              <Link
                key={st.id}
                href={`/stores/${st.slug}`}
                className="group bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 hover:border-teal-300 hover:shadow-md transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <Store size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 group-hover:text-teal-700 truncate">
                      {st.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {st._count.products} active product(s)
                      {st.city ? ` · ${st.city}` : ""}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  size={16}
                  className="text-slate-300 group-hover:text-teal-700 shrink-0 transition"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Catalog Section */}
      <section id="catalog" className="space-y-6 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
              Marketplace Catalog
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Browse Products
            </h2>
          </div>
          <p className="text-sm text-slate-500 font-medium">
            Showing {products.length} of {totalCount} item(s)
          </p>
        </div>

        <Suspense fallback={null}>
          <CatalogFilters categories={categories} />
        </Suspense>

        {products.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="w-6 h-6" />}
            title="No matching products found"
            description="Try adjusting your search keywords, category, or price range."
            action={
              <Link
                href="/"
                scroll={false}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
              >
                Reset Filters
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.map((product) => (
              <StoreProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          lastPage={lastPage}
          buildHref={buildPageHref}
        />
      </section>
    </div>
  );
}
