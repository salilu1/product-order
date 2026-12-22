"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { useCart, type CartItem } from "@/context/CartContext";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { EmptyState } from "@/components/ui/Feedback";
import {
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  ShoppingBag,
  Store,
  ArrowRight,
} from "lucide-react";

export default function CartPage() {
  const { cartItems, updateCartItem, removeCartItem } = useCart();
  const { success, error: showError } = useToast();
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  const groupedByStore = useMemo(() => {
    const groups = new Map<
      string,
      { storeName: string; storeSlug: string | null; items: CartItem[]; subtotal: number }
    >();

    for (const item of cartItems) {
      const key = item.storeId || "default";
      const existing = groups.get(key) ?? {
        storeName: item.storeName || "Marketplace Store",
        storeSlug: item.storeSlug ?? null,
        items: [],
        subtotal: 0,
      };
      existing.items.push(item);
      existing.subtotal += item.price * item.quantity;
      groups.set(key, existing);
    }

    return Array.from(groups.entries());
  }, [cartItems]);

  const totalPrice = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems]
  );

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  async function handleQuantityChange(productId: string, newQty: number) {
    if (newQty < 1) return;
    setBusyProductId(productId);
    try {
      await updateCartItem(productId, newQty);
    } catch {
      showError("Could not update quantity");
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleRemove(productId: string, name: string) {
    setBusyProductId(productId);
    try {
      await removeCartItem(productId);
      success(`Removed ${name} from cart`);
    } catch {
      showError("Failed to remove item");
    } finally {
      setBusyProductId(null);
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Your shopping cart is empty"
          description="Browse products from verified merchants and add items from multiple stores into one unified cart."
          action={
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
            >
              <ArrowLeft size={16} /> Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft size={14} /> Continue Shopping
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900">
          Shopping Cart
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {totalItems} item(s) across {groupedByStore.length} merchant store(s)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Store-grouped Cart Items */}
        <div className="lg:col-span-2 space-y-6">
          {groupedByStore.map(([storeKey, group]) => (
            <section
              key={storeKey}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Store size={16} className="text-teal-700" />
                  {group.storeSlug ? (
                    <Link
                      href={`/stores/${group.storeSlug}`}
                      className="hover:text-teal-700 transition"
                    >
                      {group.storeName}
                    </Link>
                  ) : (
                    <span>{group.storeName}</span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-500">
                  Store Subtotal: {formatCurrency(group.subtotal)}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((item) => {
                  const busy = busyProductId === item.productId;
                  const maxStock = item.stock ?? 999;
                  return (
                    <div
                      key={item.productId}
                      className="p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <Link
                        href={`/products/${item.productId}`}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0"
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 space-y-1">
                        <Link
                          href={`/products/${item.productId}`}
                          className="font-bold text-slate-900 hover:text-teal-700 transition truncate block"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs font-semibold text-slate-500">
                          {formatCurrency(item.price)} each
                          {item.stock !== undefined && ` · ${item.stock} in stock`}
                        </p>

                        <div className="pt-2 flex items-center gap-3">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              disabled={busy || item.quantity <= 1}
                              onClick={() =>
                                void handleQuantityChange(
                                  item.productId,
                                  item.quantity - 1
                                )
                              }
                              aria-label="Decrease quantity"
                              className="p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-9 text-center text-xs font-bold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busy || item.quantity >= maxStock}
                              onClick={() =>
                                void handleQuantityChange(
                                  item.productId,
                                  item.quantity + 1
                                )
                              }
                              aria-label="Increase quantity"
                              className="p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRemove(item.productId, item.name)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 transition"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-base font-extrabold text-slate-900">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Summary */}
        <aside>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sticky top-24 space-y-5 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Order Summary
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({totalItems})</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Participating Stores</span>
                <span className="font-semibold text-slate-900">
                  {groupedByStore.length}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span className="text-emerald-700 font-semibold">Free</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
            >
              Proceed to Checkout <ArrowRight size={16} />
            </Link>

            <p className="text-[11px] text-center text-slate-400">
              Final prices and stock are verified on the server at checkout.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
