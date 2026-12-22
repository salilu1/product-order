"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { useSession } from "next-auth/react";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  stock?: number;
  storeId?: string | null;
  storeName?: string | null;
  storeSlug?: string | null;
};

export type CartContextType = {
  cartItems: CartItem[];
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  addToCart: (item: CartItem) => Promise<void>;
  updateCartItem: (productId: string, quantity: number) => Promise<void>;
  removeCartItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
  totalItems: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const isAuthenticated = status === "authenticated";
  const isCustomer = session?.user?.role === "CUSTOMER";

  /**
   * Fetch cart ONLY for logged-in CUSTOMER accounts
   */
  const refreshCart = React.useCallback(async () => {
    if (!isAuthenticated || !isCustomer) {
      setCartItems([]);
      return;
    }

    try {
      const res = await fetch("/api/cart", {
        credentials: "include",
      });

      if (!res.ok) return;

      const data = await res.json();

      setCartItems(
        (data.items ?? []).map(
          (i: {
            productId: string;
            price: string | number;
            quantity: number;
            product: {
              name: string;
              imageUrl: string;
              stock?: number;
              store?: { id: string; name: string; slug: string } | null;
            };
          }) => ({
            productId: i.productId,
            name: i.product.name,
            price: Number(i.price),
            quantity: i.quantity,
            imageUrl: i.product.imageUrl,
            stock: i.product.stock,
            storeId: i.product.store?.id ?? null,
            storeName: i.product.store?.name ?? null,
            storeSlug: i.product.store?.slug ?? null,
          })
        )
      );
    } catch {
      // intentionally silent
    }
  }, [isAuthenticated, isCustomer]);

  useEffect(() => {
    if (!isAuthenticated || !isCustomer) {
      return;
    }

    let active = true;
    fetch("/api/cart", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCartItems(
          (data.items ?? []).map(
            (i: {
              productId: string;
              price: string | number;
              quantity: number;
              product: {
                name: string;
                imageUrl: string;
                stock?: number;
                store?: { id: string; name: string; slug: string } | null;
              };
            }) => ({
              productId: i.productId,
              name: i.product.name,
              price: Number(i.price),
              quantity: i.quantity,
              imageUrl: i.product.imageUrl,
              stock: i.product.stock,
              storeId: i.product.store?.id ?? null,
              storeName: i.product.store?.name ?? null,
              storeSlug: i.product.store?.slug ?? null,
            })
          )
        );
      })
      .catch(() => {
        // intentionally silent
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, isCustomer]);

  const addToCart = React.useCallback(
    async (item: CartItem) => {
      if (!isAuthenticated || !isCustomer) return;

      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          quantity: item.quantity,
        }),
      });

      if (res.ok) await refreshCart();
      else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to add to cart");
      }
    },
    [isAuthenticated, isCustomer, refreshCart]
  );

  const updateCartItem = React.useCallback(
    async (productId: string, quantity: number) => {
      if (!isAuthenticated || !isCustomer) return;

      const res = await fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });

      if (res.ok) await refreshCart();
    },
    [isAuthenticated, isCustomer, refreshCart]
  );

  const removeCartItem = React.useCallback(
    async (productId: string) => {
      if (!isAuthenticated || !isCustomer) return;

      const res = await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      if (res.ok) await refreshCart();
    },
    [isAuthenticated, isCustomer, refreshCart]
  );

  const clearCart = React.useCallback(async () => {
    if (!isAuthenticated || !isCustomer) {
      setCartItems([]);
      return;
    }

    const res = await fetch("/api/cart/clear", { method: "POST" });

    if (res.ok) setCartItems([]);
  }, [isAuthenticated, isCustomer]);

  const displayedItems = isAuthenticated && isCustomer ? cartItems : [];
  const totalItems = displayedItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems: displayedItems,
        setCartItems,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        refreshCart,
        totalItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
