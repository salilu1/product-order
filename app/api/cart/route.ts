import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";
import { cartAddSchema, cartDeleteSchema, cartUpdateSchema } from "@/lib/validators/order";
import { getEffectivePrice } from "@/lib/format";

const CART_INCLUDE = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          discountPrice: true,
          stock: true,
          imageUrl: true,
          status: true,
          store: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              status: true,
              merchantProfile: { select: { status: true } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

function formatCartResponse(cart: Awaited<ReturnType<typeof getOrCreateCart>>) {
  return {
    id: cart.id,
    userId: cart.userId,
    items: cart.items.map((item) => {
      const livePrice = getEffectivePrice(
        item.product.price.toString(),
        item.product.discountPrice?.toString() ?? null
      );
      return {
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        price: livePrice,
        product: {
          ...item.product,
          price: Number(item.product.price),
          discountPrice: item.product.discountPrice
            ? Number(item.product.discountPrice)
            : null,
        },
      };
    }),
  };
}

async function getOrCreateCart(userId: string) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: CART_INCLUDE,
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: CART_INCLUDE,
    });
  }

  return cart;
}

export async function GET() {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  const cart = await getOrCreateCart(auth.user.id);
  return NextResponse.json(formatCartResponse(cart));
}

export async function POST(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const { productId, quantity } = cartAddSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        status: "ACTIVE",
        store: {
          status: "ACTIVE",
          merchantProfile: { status: "APPROVED" },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found or currently unavailable" },
        { status: 404 }
      );
    }

    const cart = await getOrCreateCart(auth.user.id);

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    const targetQty = (existingItem?.quantity ?? 0) + quantity;
    if (targetQty > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} unit(s) available in stock` },
        { status: 400 }
      );
    }

    const livePrice = getEffectivePrice(
      product.price.toString(),
      product.discountPrice?.toString() ?? null
    );

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: targetQty, price: livePrice.toFixed(2) },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
          price: livePrice.toFixed(2),
        },
      });
    }

    const updatedCart = await getOrCreateCart(auth.user.id);
    return NextResponse.json(formatCartResponse(updatedCart));
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid cart request" },
        { status: 400 }
      );
    }
    console.error("CART POST ERROR:", err);
    return NextResponse.json({ error: "Failed to add item" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const { productId, quantity } = cartUpdateSchema.parse(body);

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true, status: true, price: true, discountPrice: true },
    });

    if (!product || product.status !== "ACTIVE") {
      return NextResponse.json({ error: "Product unavailable" }, { status: 404 });
    }

    if (quantity > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} unit(s) available in stock` },
        { status: 400 }
      );
    }

    const cart = await getOrCreateCart(auth.user.id);
    const livePrice = getEffectivePrice(
      product.price.toString(),
      product.discountPrice?.toString() ?? null
    );

    await prisma.cartItem.updateMany({
      where: { cartId: cart.id, productId },
      data: { quantity, price: livePrice.toFixed(2) },
    });

    const updatedCart = await getOrCreateCart(auth.user.id);
    return NextResponse.json(formatCartResponse(updatedCart));
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid quantity" },
        { status: 400 }
      );
    }
    console.error("CART PUT ERROR:", err);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const { productId } = cartDeleteSchema.parse(body);

    const cart = await getOrCreateCart(auth.user.id);
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId },
    });

    const updatedCart = await getOrCreateCart(auth.user.id);
    return NextResponse.json(formatCartResponse(updatedCart));
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }
    console.error("CART DELETE ERROR:", err);
    return NextResponse.json({ error: "Failed to remove item" }, { status: 500 });
  }
}
