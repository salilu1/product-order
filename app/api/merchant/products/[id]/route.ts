import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { updateProductSchema } from "@/lib/validators/product";
import { uploadImage, deleteImage } from "@/lib/supabase";

type RouteProps = { params: Promise<{ id: string }> };

// GET single product (strictly owned by merchant's store)
export async function GET(_: Request, { params }: RouteProps) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { id, storeId: merchant.store.id },
    include: {
      category: { select: { id: true, name: true } },
      images: { orderBy: { sortOrder: "asc" } },
      stockMovements: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(product);
}

// PUT update own product (prevents cross-merchant IDOR)
export async function PUT(req: Request, { params }: RouteProps) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  const { id } = await params;

  const existing = await prisma.product.findFirst({
    where: { id, storeId: merchant.store.id },
    select: { id: true, price: true, stock: true, imageUrl: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const formData = await req.formData();

    const parsed = updateProductSchema.parse({
      ...(formData.get("name") !== null && { name: formData.get("name") }),
      ...(formData.get("description") !== null && {
        description: formData.get("description"),
      }),
      ...(formData.get("sku") !== null && { sku: formData.get("sku") || null }),
      ...(formData.get("price") !== null && { price: formData.get("price") }),
      ...(formData.get("discountPrice") !== null && {
        discountPrice: formData.get("discountPrice")
          ? formData.get("discountPrice")
          : null,
      }),
      ...(formData.get("stock") !== null && { stock: formData.get("stock") }),
      ...(formData.get("lowStockThreshold") !== null && {
        lowStockThreshold: formData.get("lowStockThreshold"),
      }),
      ...(formData.get("categoryId") !== null && {
        categoryId: formData.get("categoryId"),
      }),
      ...(formData.get("status") !== null && { status: formData.get("status") }),
    });

    const effectivePrice = parsed.price ?? Number(existing.price);
    if (
      parsed.discountPrice !== undefined &&
      parsed.discountPrice !== null &&
      parsed.discountPrice >= effectivePrice
    ) {
      return NextResponse.json(
        { error: "Discount price must be lower than regular price" },
        { status: 400 }
      );
    }

    if (parsed.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: parsed.categoryId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!category) {
        return NextResponse.json({ error: "Inactive or invalid category" }, { status: 400 });
      }
    }

    const newImage = formData.get("image");
    let newImageUrl: string | undefined;
    if (newImage instanceof File && newImage.size > 0) {
      newImageUrl = await uploadImage(newImage, `stores/${merchant.store.id}`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: existing.id },
        data: {
          ...(parsed.name !== undefined && { name: parsed.name }),
          ...(parsed.description !== undefined && { description: parsed.description }),
          ...(parsed.sku !== undefined && { sku: parsed.sku }),
          ...(parsed.price !== undefined && { price: parsed.price.toFixed(2) }),
          ...(parsed.discountPrice !== undefined && {
            discountPrice:
              parsed.discountPrice !== null ? parsed.discountPrice.toFixed(2) : null,
          }),
          ...(parsed.stock !== undefined && { stock: parsed.stock }),
          ...(parsed.lowStockThreshold !== undefined && {
            lowStockThreshold: parsed.lowStockThreshold,
          }),
          ...(parsed.categoryId !== undefined && { categoryId: parsed.categoryId }),
          ...(parsed.status !== undefined && { status: parsed.status }),
          ...(newImageUrl !== undefined && { imageUrl: newImageUrl }),
        },
        include: {
          category: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });

      if (parsed.stock !== undefined && parsed.stock !== existing.stock) {
        await tx.stockMovement.create({
          data: {
            productId: existing.id,
            type: "ADJUSTMENT",
            quantityChange: parsed.stock - existing.stock,
            previousStock: existing.stock,
            newStock: parsed.stock,
            reason: "Manual update from product editor",
            performedById: merchant.user.id,
          },
        });
      }

      return prod;
    });

    if (newImageUrl && existing.imageUrl && existing.imageUrl !== newImageUrl) {
      await deleteImage(existing.imageUrl);
    }

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("MERCHANT UPDATE PRODUCT ERROR:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

// DELETE own product (archives safely if referenced by historical orders)
export async function DELETE(_: Request, { params }: RouteProps) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  const { id } = await params;

  const existing = await prisma.product.findFirst({
    where: { id, storeId: merchant.store.id },
    select: {
      id: true,
      imageUrl: true,
      _count: { select: { orderitem: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  // Preserve historical order integrity: archive instead of hard-delete if ordered
  if (existing._count.orderitem > 0) {
    await prisma.product.update({
      where: { id: existing.id },
      data: { status: "ARCHIVED" },
    });
    return NextResponse.json({
      message: "Product archived because it appears in historical orders",
      archived: true,
    });
  }

  await prisma.product.delete({ where: { id: existing.id } });
  if (existing.imageUrl) {
    await deleteImage(existing.imageUrl);
  }

  return NextResponse.json({ message: "Product deleted", archived: false });
}
