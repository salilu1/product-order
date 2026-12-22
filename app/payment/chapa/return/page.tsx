"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { Loader2, AlertCircle } from "lucide-react";

function ChapaReturnComponent() {
  const { clearCart } = useCart();
  const searchParams = useSearchParams();
  const router = useRouter();
  const txRef = searchParams.get("tx_ref");

  const [status, setStatus] = useState<"loading" | "failed">("loading");
  const clearCartRef = useRef(clearCart);
  clearCartRef.current = clearCart;

  useEffect(() => {
    if (!txRef) return;

    let isMounted = true;
    let timeoutId: ReturnType<typeof setTimeout>;
    let attempts = 0;

    const checkStatus = async () => {
      attempts++;
      try {
        const res = await fetch(
          `/api/payments/chapa/verify?tx_ref=${encodeURIComponent(txRef)}`
        );
        const data = await res.json();

        if (!isMounted) return;

        if (data.status === "SUCCESS") {
          await clearCartRef.current();
          router.replace(`/order/success?tx_ref=${encodeURIComponent(txRef)}`);
          return;
        }

        if (data.status === "FAILED") {
          setStatus("failed");
          return;
        }

        if (attempts < 15) {
          timeoutId = setTimeout(checkStatus, 2000);
        } else {
          setStatus("failed");
        }
      } catch {
        if (attempts < 15) {
          timeoutId = setTimeout(checkStatus, 3500);
        } else if (isMounted) {
          setStatus("failed");
        }
      }
    };

    void checkStatus();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [txRef, router]);

  if (!txRef) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="font-bold text-slate-900">Invalid payment reference.</p>
          <Link
            href="/orders"
            className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
          >
            Go to My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center max-w-md w-full space-y-4 shadow-xs">
        {status === "loading" ? (
          <>
            <Loader2 className="w-10 h-10 text-teal-700 animate-spin mx-auto" />
            <h1 className="text-xl font-extrabold text-slate-900">
              Confirming Your Payment
            </h1>
            <p className="text-sm text-slate-500">
              Verifying transaction <span className="font-mono">{txRef}</span>{" "}
              with Chapa. Please do not close this window.
            </p>
          </>
        ) : (
          <>
            <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
            <h1 className="text-xl font-extrabold text-slate-900">
              Payment Not Confirmed
            </h1>
            <p className="text-sm text-slate-500">
              Your payment could not be verified yet. Your order is saved and you
              can retry payment from your orders page.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/orders"
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
              >
                View My Orders
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ChapaReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-teal-700 animate-spin" />
        </div>
      }
    >
      <ChapaReturnComponent />
    </Suspense>
  );
}
