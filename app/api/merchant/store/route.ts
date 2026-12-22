import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { updateStoreSchema } from "@/lib/validators/merchant";

// GET authenticated merchant's profile + own store
export async function GET() {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;

  const store = merchant.store
    ? await prisma.store.findUnique({
        where: { id: merchant.store.id },
        include: {
          merchantProfile: {
            select: {
              id: true,
              businessName: true,
              businessEmail: true,
              businessPhone: true,
              taxId: true,
              status: true,
              rejectionReason: true,
              reviewedAt: true,
            },
          },
          _count: { select: { products: true, merchantOrders: true } },
        },
      })
    : null;

  return NextResponse.json({
    merchantProfile: merchant.merchantProfile,
    store,
  });
}

// PUT update own store information (ownership strictly bound to session store)
export async function PUT(req: Request) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;

  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data = updateStoreSchema.parse(body);

    // Prevent unapproved/suspended merchants from activating their own store
    if (data.status === "ACTIVE" && merchant.merchantProfile.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Store cannot be activated until merchant account is approved" },
        { status: 403 }
      );
    }

    const updated = await prisma.store.update({
      where: { id: merchant.store.id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.contactEmail !== undefined && { contactEmail: data.contactEmail || null }),
        ...(data.contactPhone !== undefined && { contactPhone: data.contactPhone || null }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("UPDATE STORE ERROR:", err);
    return NextResponse.json({ error: "Failed to update store" }, { status: 500 });
  }
}
