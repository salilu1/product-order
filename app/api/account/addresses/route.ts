import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";
import { addressSchema } from "@/lib/validators/merchant";

export async function GET() {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  const addresses = await prisma.address.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(addresses);
}

export async function POST(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const data = addressSchema.parse(body);

    const address = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.address.count({
        where: { userId: auth.user.id },
      });

      const shouldBeDefault = data.isDefault || existingCount === 0;

      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: auth.user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: auth.user.id,
          label: data.label || null,
          fullName: data.fullName,
          phoneNumber: data.phoneNumber,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 || null,
          city: data.city,
          region: data.region || null,
          postalCode: data.postalCode || null,
          country: data.country || "Ethiopia",
          isDefault: shouldBeDefault,
        },
      });
    });

    return NextResponse.json(address, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid address data" },
        { status: 400 }
      );
    }
    console.error("ADDRESS CREATE ERROR:", err);
    return NextResponse.json(
      { error: "Failed to save address" },
      { status: 500 }
    );
  }
}
