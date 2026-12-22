import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency, getEffectivePrice } from "@/lib/format";
import { ArrowLeft, Store, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { ProductGallery } from "./components/ProductGallery";
import AddToCartSection from "./components/AddToCartSection";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;

  // Enforce active product + active approved store on the server
  const product = await prisma.product.findFirst({
    where: {
      id,
      status: "ACTIVE",
      store: {
        status: "ACTIVE",
        merchantProfile: { status: "APPROVED" },
      },
    },
    include: {
      category: { select: { id: true, name: true } },
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          description: true,
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product) {
    notFound();
  }

  const relatedRaw = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      status: "ACTIVE",
      store: {
        status: "ACTIVE",
        merchantProfile: { status: "APPROVED" },
      },
    },
    include: {
      category: { select: { id: true, name: true } },
      store: { select: { id: true, name: true, slug: true } },
    },
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  const basePrice = Number(product.price);
  const discountPrice = product.discountPrice
    ? Number(product.discountPrice)
    : null;
  const effectivePrice = getEffectivePrice(basePrice, discountPrice);
  const hasDiscount = effectivePrice < basePrice;

  const galleryImages =
    product.images.length > 0
      ? product.images
      : [{ id: "primary", url: product.imageUrl, altText: product.name }];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14">
        {/* Multi-Image Gallery */}
        <ProductGallery images={galleryImages} alt={product.name} />

        {/* Product Info */}
        <div className="flex flex-col justify-center space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/?categoryId=${product.category.id}`}
              className="text-xs font-bold uppercase tracking-wider text-teal-700 hover:underline"
            >
              {product.category.name}
            </Link>
            {product.sku && (
              <span className="text-xs font-mono text-slate-400">
                · SKU: {product.sku}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {product.name}
          </h1>

          {/* Price Block */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatCurrency(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-slate-400 line-through">
                  {formatCurrency(basePrice)}
                </span>
                <Badge variant="danger">
                  Save {Math.round(((basePrice - effectivePrice) / basePrice) * 100)}%
                </Badge>
              </>
            )}
          </div>

          {/* Stock Status */}
          <div>
            {product.stock > 0 ? (
              <Badge variant={product.stock <= product.lowStockThreshold ? "warning" : "success"}>
                In Stock ({product.stock} available)
              </Badge>
            ) : (
              <Badge variant="danger">Out of Stock</Badge>
            )}
          </div>

          {/* Description */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Product Description
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Add to Cart */}
          <AddToCartSection
            productId={product.id}
            name={product.name}
            price={effectivePrice}
            stock={product.stock}
            imageUrl={product.imageUrl}
          />

          {/* Merchant Store Card */}
          <Link
            href={`/stores/${product.store.slug}`}
            className="mt-2 p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-300 transition flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <Store size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Sold By
                </p>
                <p className="font-bold text-slate-900 truncate">
                  {product.store.name}
                </p>
                {product.store.city && (
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin size={11} /> {product.store.city}
                  </p>
                )}
              </div>
            </div>
            <span className="text-xs font-bold text-teal-700 shrink-0">
              Visit Store →
            </span>
          </Link>

          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-teal-700" />
            Protected checkout with Chapa · Prices in ETB
          </p>
        </div>
      </div>

      {/* Related Products */}
      {relatedRaw.length > 0 && (
        <section className="border-t border-slate-200 pt-10 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Related Products
              </h2>
              <p className="text-sm text-slate-500">
                More from {product.category.name}
              </p>
            </div>
            <Link
              href={`/?categoryId=${product.categoryId}`}
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedRaw.map((item) => (
              <StoreProductCard
                key={item.id}
                product={{
                  id: item.id,
                  name: item.name,
                  price: Number(item.price),
                  discountPrice: item.discountPrice
                    ? Number(item.discountPrice)
                    : null,
                  stock: item.stock,
                  imageUrl: item.imageUrl,
                  category: item.category,
                  store: item.store,
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
