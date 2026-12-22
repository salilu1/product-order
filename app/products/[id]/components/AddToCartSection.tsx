"use client";

import { signIn, useSession } from "next-auth/react";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/components/ui/Toast";
import { ShoppingCart, Minus, Plus, Loader2 } from "lucide-react";

type Props = {
  productId: string;
  stock: number;
  name: string;
  price: number;
  imageUrl: string;
};

export default function AddToCartSection({
  productId,
  stock,
  name,
  price,
  imageUrl,
}: Props) {
  const { data: session } = useSession();
  const { addToCart } = useCart();
  const { success, error: showError, info } = useToast();

  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);

  const isOutOfStock = stock === 0;
  const isNonCustomer =
    session?.user?.role === "ADMIN" || session?.user?.role === "MERCHANT";

  const handleAdd = async () => {
    if (!session) {
      info("Please sign in as a customer to add items to your cart.");
      await signIn(undefined, {
        callbackUrl: window.location.pathname,
      });
      return;
    }

    if (isNonCustomer) {
      showError("Only customer accounts can add items to a cart.");
      return;
    }

    if (isOutOfStock) return;

    setLoading(true);
    try {
      await addToCart({ productId, name, price, quantity: qty, imageUrl });
      success(`Added ${qty} × ${name} to cart`);
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Failed to add to cart"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pt-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="inline-flex items-center border border-slate-200 rounded-xl bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={isOutOfStock || loading || isNonCustomer || qty <= 1}
            aria-label="Decrease quantity"
            className="p-3 text-slate-600 hover:bg-slate-50 disabled:opacity-40 rounded-l-xl"
          >
            <Minus size={16} />
          </button>
          <span className="w-12 text-center font-bold text-sm text-slate-900">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(stock, q + 1))}
            disabled={isOutOfStock || loading || isNonCustomer || qty >= stock}
            aria-label="Increase quantity"
            className="p-3 text-slate-600 hover:bg-slate-50 disabled:opacity-40 rounded-r-xl"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock || loading || isNonCustomer}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-bold transition shadow-sm"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <ShoppingCart size={18} />
          )}
          {loading
            ? "Adding..."
            : isOutOfStock
              ? "Out of Stock"
              : isNonCustomer
                ? "Customer Account Required"
                : "Add to Cart"}
        </button>
      </div>

      {!session && (
        <p className="text-xs text-slate-500">
          Sign in with a customer account to add items to your cart.
        </p>
      )}
      {isNonCustomer && (
        <p className="text-xs text-amber-700 font-medium">
          Merchant and Admin accounts cannot place customer orders.
        </p>
      )}
    </div>
  );
}
