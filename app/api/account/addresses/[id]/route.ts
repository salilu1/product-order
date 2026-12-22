import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";
import { addressSchema } from "@/lib/validators/merchant";

type RouteProps = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: RouteProps) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const existing = await prisma.address.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data = addressSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: auth.user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id: existing.id },
        data: {
          label: data.label || null,
          fullName: data.fullName,
          phoneNumber: data.phoneNumber,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 || null,
          city: data.city,
          region: data.region || null,
          postalCode: data.postalCode || null,
          country: data.country || "Ethiopia",
          ...(data.isDefault !== undefined && { isDefault: data.isDefault }),
        },
      });
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid address data" },
        { status: 400 }
      );
    }
    console.error("ADDRESS UPDATE ERROR:", err);
    return NextResponse.json(
      { error: "Failed to update address" },
      { status: 500 }
    );
  }
}

export async function DELETE(_: Request, { params }: RouteProps) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const existing = await prisma.address.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true, isDefault: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id: existing.id } });

    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId: auth.user.id },
        orderBy: { createdAt: "desc" },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }
  });

  return NextResponse.json({ message: "Address deleted" });
}
