import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";

// GET all merchant applications & stores (ADMIN only)
export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || undefined;

  const merchants = await prisma.merchantProfile.findMany({
    where:
      status && ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"].includes(status)
        ? { status: status as "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED" }
        : undefined,
    include: {
      user: { select: SAFE_USER_SELECT },
      store: {
        include: {
          _count: { select: { products: true, merchantOrders: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(merchants);
}
