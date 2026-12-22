import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";

export async function POST() {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const cart = await prisma.cart.findUnique({ where: { userId: auth.user.id } });
    if (!cart) {
      return NextResponse.json({ id: null, items: [] });
    }

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    return NextResponse.json({ id: cart.id, userId: auth.user.id, items: [] });
  } catch (err) {
    console.error("Clear cart error:", err);
    return NextResponse.json({ error: "Failed to clear cart" }, { status: 500 });
  }
}
