import { NextResponse } from "next/server";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";
import { initializeChapaPayment } from "@/lib/payments/chapa";

export async function POST(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const orderId = typeof body?.orderId === "string" ? body.orderId : "";

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const result = await initializeChapaPayment({
      orderId,
      userId: auth.user.id,
    });

    return NextResponse.json({
      checkoutUrl: result.checkoutUrl,
      txRef: result.txRef,
      paymentId: result.paymentId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment initialization failed";
    const status = message === "Order not found" ? 404 : 400;
    console.error("CHAPA INIT ERROR:", message);
    return NextResponse.json({ error: message }, { status });
  }
}
