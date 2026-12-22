import Link from "next/link";
import Image from "next/image";
import { Store } from "lucide-react";
import { getEffectivePrice } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { PriceDisplay } from "@/components/ui/PriceDisplay";

export type StoreProductCardItem = {
  id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  imageUrl: string;
  category: { id: string; name: string };
  store: { id: string; name: string; slug: string };
};

export function StoreProductCard({
  product,
  hideStoreLink = false,
}: {
  product: StoreProductCardItem;
  hideStoreLink?: boolean;
}) {
  const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
  const hasDiscount = effectivePrice < product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0;

  return (
    <article className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col">
      <Link
        href={`/products/${product.id}`}
        className="relative aspect-square bg-slate-100 overflow-hidden block"
      >
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {hasDiscount && (
            <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold shadow-xs">
              -{discountPct}%
            </span>
          )}
          {product.stock === 0 && <Badge variant="danger">Out of Stock</Badge>}
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span className="truncate">{product.category.name}</span>
            {product.stock > 0 && product.stock <= 5 && (
              <span className="text-amber-600 shrink-0">
                Only {product.stock} left
              </span>
            )}
          </div>

          <Link
            href={`/products/${product.id}`}
            className="block font-bold text-slate-900 group-hover:text-teal-700 transition line-clamp-2 leading-snug text-sm sm:text-base"
          >
            {product.name}
          </Link>

          {!hideStoreLink && (
            <Link
              href={`/stores/${product.store.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700 transition"
            >
              <Store size={12} />
              <span className="truncate">{product.store.name}</span>
            </Link>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <PriceDisplay
            price={product.price}
            discountPrice={product.discountPrice}
          />
        </div>
      </div>
    </article>
  );
}
