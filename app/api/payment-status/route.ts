import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError } from "@/lib/auth/rbac";
import { finalizeChapaPayment } from "@/lib/payments/chapa";

export async function GET(req: Request) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(req.url);
  const txRef = searchParams.get("tx_ref");

  if (!txRef) {
    return NextResponse.json({ status: "NOT_FOUND" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({
    where: { txRef },
    select: { userId: true, status: true },
  });

  if (!payment) {
    return NextResponse.json({ status: "NOT_FOUND" }, { status: 404 });
  }

  if (auth.user.role !== "ADMIN" && payment.userId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (payment.status === "SUCCESS") {
    return NextResponse.json({ status: "SUCCESS" });
  }

  const result = await finalizeChapaPayment(txRef, "STATUS");
  return NextResponse.json({ status: result.status });
}
