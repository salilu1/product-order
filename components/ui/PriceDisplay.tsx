import { formatCurrency, getEffectivePrice } from "@/lib/format";

export function PriceDisplay({
  price,
  discountPrice,
  currency = "ETB",
  size = "md",
}: {
  price: number;
  discountPrice?: number | null;
  currency?: string;
  size?: "sm" | "md" | "lg";
}) {
  const effective = getEffectivePrice(price, discountPrice);
  const hasDiscount = effective < price;

  const mainClass =
    size === "lg"
      ? "text-3xl font-extrabold text-slate-900"
      : size === "sm"
        ? "text-sm font-extrabold text-slate-900"
        : "text-base font-extrabold text-slate-900";

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={mainClass}>{formatCurrency(effective, currency)}</span>
      {hasDiscount && (
        <span className="text-xs text-slate-400 line-through font-medium">
          {formatCurrency(price, currency)}
        </span>
      )}
    </div>
  );
}
