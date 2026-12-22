import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError } from "@/lib/auth/rbac";
import { finalizeChapaPayment } from "@/lib/payments/chapa";

export async function GET(req: Request) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const url = new URL(req.url);
  const txRef = url.searchParams.get("tx_ref");

  if (!txRef) {
    return NextResponse.json({ error: "Missing tx_ref" }, { status: 400 });
  }

  // Enforce ownership check so users cannot verify/probe other users' payments
  const payment = await prisma.payment.findUnique({
    where: { txRef },
    select: { userId: true },
  });

  if (!payment) {
    return NextResponse.json({ status: "FAILED", error: "Payment not found" }, { status: 404 });
  }

  if (auth.user.role !== "ADMIN" && payment.userId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await finalizeChapaPayment(txRef, "VERIFY");
  return NextResponse.json(result);
}
