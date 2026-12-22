"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart, type CartItem } from "@/context/CartContext";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import {
  MapPin,
  Store,
  CreditCard,
  Plus,
  Loader2,
  ArrowLeft,
  ShoppingCart,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

type SavedAddress = {
  id: string;
  label: string | null;
  fullName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  region: string | null;
  isDefault: boolean;
};

export default function CheckoutPage() {
  const { cartItems } = useCart();
  const { success, error: showError } = useToast();

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showNewAddress, setShowNewAddress] = useState(false);

  const [newAddress, setNewAddress] = useState({
    label: "",
    fullName: "",
    phoneNumber: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
  });
  const [savingAddress, setSavingAddress] = useState(false);

  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    id: string;
    orderNumber?: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/account/addresses")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SavedAddress[]) => {
        const list = Array.isArray(data) ? data : [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddress(true);
      })
      .catch(() => setShowNewAddress(true))
      .finally(() => setLoadingAddresses(false));
  }, []);

  const groupedByStore = useMemo(() => {
    const groups = new Map<
      string,
      { storeName: string; items: CartItem[]; subtotal: number }
    >();
    for (const item of cartItems) {
      const key = item.storeId || "default";
      const existing = groups.get(key) ?? {
        storeName: item.storeName || "Marketplace Store",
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
    () => cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [cartItems]
  );

  async function saveInlineAddress(): Promise<string> {
    const fullName = newAddress.fullName.trim();
    const phoneNumber = newAddress.phoneNumber.trim();
    const addressLine1 = newAddress.addressLine1.trim();
    const city = newAddress.city.trim();

    if (fullName.length < 2) {
      throw new Error("Please enter the recipient's full name.");
    }
    if (phoneNumber.length < 9) {
      throw new Error("Please enter a valid phone number (at least 9 digits).");
    }
    if (addressLine1.length < 3) {
      throw new Error("Please enter a street address or area.");
    }
    if (city.length < 2) {
      throw new Error("Please enter your city.");
    }

    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newAddress,
        fullName,
        phoneNumber,
        addressLine1,
        city,
        isDefault: addresses.length === 0,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || "Failed to save delivery address");
    }

    setAddresses((prev) => [data, ...prev]);
    setSelectedAddressId(data.id);
    setShowNewAddress(false);
    setNewAddress({
      label: "",
      fullName: "",
      phoneNumber: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      region: "",
    });
    return data.id as string;
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    setSavingAddress(true);
    try {
      await saveInlineAddress();
      success("Delivery address saved");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save address";
      setCheckoutError(msg);
      showError(msg);
    } finally {
      setSavingAddress(false);
    }
  }

  async function handlePlaceAndPay() {
    if (submitting || cartItems.length === 0) return;
    setCheckoutError(null);
    setSubmitting(true);

    let redirecting = false;

    try {
      // 1. Reuse existing pending order if payment initialization is being retried
      let orderId = pendingOrder?.id;

      if (!orderId) {
        let addressIdToUse = selectedAddressId;

        if (showNewAddress || !addressIdToUse) {
          addressIdToUse = await saveInlineAddress();
        }

        // 2. Create parent order + merchant sub-orders (prices & stock verified server-side)
        const orderRes = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            })),
            addressId: addressIdToUse,
            customerNotes: customerNotes.trim() || undefined,
          }),
        });

        const orderData = await orderRes.json().catch(() => ({}));
        if (!orderRes.ok || !orderData?.id) {
          throw new Error(orderData?.error || "Order creation failed");
        }

        orderId = orderData.id as string;
        setPendingOrder({
          id: orderId,
          orderNumber: orderData.orderNumber,
        });
      }

      // 3. Initialize single Chapa payment for the parent order
      const payRes = await fetch("/api/payments/chapa/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const payData = await payRes.json().catch(() => ({}));
      if (!payRes.ok || !payData?.checkoutUrl) {
        throw new Error(
          payData?.error ||
            "Order created, but Chapa payment initialization failed. Click Retry Payment below."
        );
      }

      redirecting = true;
      window.location.href = payData.checkoutUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Checkout failed";
      setCheckoutError(msg);
      showError(msg);
    } finally {
      if (!redirecting) {
        setSubmitting(false);
      }
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<ShoppingCart className="w-6 h-6" />}
          title="Nothing to check out"
          description="Your cart is empty. Add products from marketplace stores before proceeding to checkout."
          action={
            <Link
              href="/"
              className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
            >
              Browse Marketplace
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
          href="/cart"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft size={14} /> Back to Cart
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900">Checkout</h1>
        <p className="text-sm text-slate-500 mt-1">
          One unified Chapa payment across {groupedByStore.length} store(s).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Delivery Address + Merchant Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          {/* Delivery Address */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin size={18} className="text-teal-700" />
                Delivery Address
              </h2>
              {addresses.length > 0 && (
                <button
                  type="button"
                  disabled={!!pendingOrder}
                  onClick={() => {
                    setCheckoutError(null);
                    setShowNewAddress((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline disabled:opacity-50"
                >
                  <Plus size={14} />
                  {showNewAddress ? "Choose Saved Address" : "Add New Address"}
                </button>
              )}
            </div>

            {loadingAddresses ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : (
              <>
                {addresses.length > 0 && !showNewAddress && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {addresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          disabled={!!pendingOrder}
                          onClick={() => {
                            setCheckoutError(null);
                            setSelectedAddressId(addr.id);
                          }}
                          className={`text-left p-4 rounded-xl border-2 transition disabled:opacity-60 ${
                            active
                              ? "border-teal-600 bg-teal-50/40"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-sm text-slate-900">
                              {addr.label || addr.fullName}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600">{addr.fullName}</p>
                          <p className="text-xs text-slate-500">
                            {addr.addressLine1}, {addr.city}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {addr.phoneNumber}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {showNewAddress && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="space-y-4 pt-2 border-t border-slate-100"
                  >
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input
                        placeholder="Label (e.g. Home, Office)"
                        value={newAddress.label}
                        onChange={(e) =>
                          setNewAddress((p) => ({ ...p, label: e.target.value }))
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                      />
                      <input
                        required
                        placeholder="Full Name *"
                        value={newAddress.fullName}
                        onChange={(e) =>
                          setNewAddress((p) => ({ ...p, fullName: e.target.value }))
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                      />
                      <input
                        required
                        type="tel"
                        placeholder="Phone Number *"
                        value={newAddress.phoneNumber}
                        onChange={(e) =>
                          setNewAddress((p) => ({
                            ...p,
                            phoneNumber: e.target.value,
                          }))
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Street Address / Area *"
                        value={newAddress.addressLine1}
                        onChange={(e) =>
                          setNewAddress((p) => ({
                            ...p,
                            addressLine1: e.target.value,
                          }))
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                      />
                      <input
                        required
                        placeholder="City * (e.g. Addis Ababa)"
                        value={newAddress.city}
                        onChange={(e) =>
                          setNewAddress((p) => ({ ...p, city: e.target.value }))
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold transition disabled:opacity-50"
                      >
                        {savingAddress && (
                          <Loader2 size={14} className="animate-spin" />
                        )}
                        Save & Use Address
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </section>

          {/* Items Grouped by Merchant */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Items by Merchant
            </h2>
            <div className="space-y-4">
              {groupedByStore.map(([storeKey, group]) => (
                <div
                  key={storeKey}
                  className="border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-800">
                      <Store size={14} className="text-teal-700" />
                      {group.storeName}
                    </span>
                    <span className="text-slate-600">
                      {formatCurrency(group.subtotal)}
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-100 px-4">
                    {group.items.map((item) => (
                      <li
                        key={item.productId}
                        className="py-3 flex justify-between items-center text-sm"
                      >
                        <span className="text-slate-700">
                          {item.name}{" "}
                          <span className="text-slate-400">× {item.quantity}</span>
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="customerNotes"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Delivery Instructions (Optional)
              </label>
              <textarea
                id="customerNotes"
                rows={2}
                disabled={!!pendingOrder}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Landmark, preferred call time..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm resize-none disabled:opacity-60"
              />
            </div>
          </section>
        </div>

        {/* Right: Payment Summary */}
        <aside>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sticky top-24 space-y-5 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Payment Summary
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="text-emerald-700 font-semibold">Free</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-lg font-extrabold text-slate-900">
                <span>Total Due</span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
            </div>

            {pendingOrder && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold">
                  Order {pendingOrder.orderNumber || pendingOrder.id.slice(0, 8)} created
                </p>
                <p>
                  Retrying payment will reuse this order without creating duplicates.{" "}
                  <Link href={`/orders/${pendingOrder.id}`} className="underline font-semibold">
                    View order
                  </Link>
                </p>
              </div>
            )}

            {checkoutError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                <span>{checkoutError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={submitting || loadingAddresses}
              onClick={handlePlaceAndPay}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-bold transition"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {pendingOrder ? "Retrying Chapa..." : "Initializing Chapa..."}
                </>
              ) : (
                <>
                  <CreditCard size={16} />
                  {pendingOrder
                    ? `Retry Payment (${formatCurrency(totalPrice)})`
                    : `Pay ${formatCurrency(totalPrice)} with Chapa`}
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <ShieldCheck size={14} className="text-teal-700" />
              Server-verified pricing & atomic inventory
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
