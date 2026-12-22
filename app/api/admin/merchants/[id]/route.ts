import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { reviewMerchantSchema } from "@/lib/validators/merchant";
import { reviewMerchantApplication } from "@/lib/services/merchant.service";

type RouteProps = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const merchant = await prisma.merchantProfile.findUnique({
    where: { id },
    include: {
      user: { select: SAFE_USER_SELECT },
      store: {
        include: {
          _count: { select: { products: true, merchantOrders: true } },
        },
      },
    },
  });

  if (!merchant) {
    return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
  }

  return NextResponse.json(merchant);
}

// PATCH approve, reject, suspend, or reactivate a merchant (ADMIN only)
export async function PATCH(req: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const body = await req.json();
    const data = reviewMerchantSchema.parse(body);

    const updated = await reviewMerchantApplication({
      merchantProfileId: id,
      adminId: auth.user.id,
      status: data.status,
      rejectionReason: data.rejectionReason,
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
    }
    console.error("ADMIN REVIEW MERCHANT ERROR:", err);
    return NextResponse.json(
      { error: "Failed to update merchant status" },
      { status: 500 }
    );
  }
}
