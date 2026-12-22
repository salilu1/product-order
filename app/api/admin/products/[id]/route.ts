import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import { updateProductSchema } from "@/lib/validators/product";
import { uploadImage, deleteImage } from "@/lib/supabase";

type RouteProps = { params: Promise<{ id: string }> };

// ADMIN only GET single product
export async function GET(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      store: { select: { id: true, name: true, slug: true, status: true } },
      images: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(product);
}

// ADMIN PUT update product
export async function PUT(req: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const formData = await req.formData();

    const parsed = updateProductSchema.parse({
      ...(formData.get("name") !== null && { name: formData.get("name") }),
      ...(formData.get("description") !== null && {
        description: formData.get("description"),
      }),
      ...(formData.get("price") !== null && { price: formData.get("price") }),
      ...(formData.get("discountPrice") !== null && {
        discountPrice: formData.get("discountPrice")
          ? formData.get("discountPrice")
          : null,
      }),
      ...(formData.get("stock") !== null && { stock: formData.get("stock") }),
      ...(formData.get("categoryId") !== null && {
        categoryId: formData.get("categoryId"),
      }),
      ...(formData.get("status") !== null && { status: formData.get("status") }),
    });

    if (parsed.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: parsed.categoryId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!category) {
        return NextResponse.json({ error: "Inactive category" }, { status: 400 });
      }
    }

    const currentProduct = await prisma.product.findUnique({
      where: { id },
      select: { imageUrl: true },
    });

    if (!currentProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const image = formData.get("image");
    let newImageUrl: string | undefined;
    if (image instanceof File && image.size > 0) {
      newImageUrl = await uploadImage(image);
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...(parsed.name !== undefined && { name: parsed.name }),
        ...(parsed.description !== undefined && { description: parsed.description }),
        ...(parsed.price !== undefined && { price: parsed.price.toFixed(2) }),
        ...(parsed.discountPrice !== undefined && {
          discountPrice:
            parsed.discountPrice !== null ? parsed.discountPrice.toFixed(2) : null,
        }),
        ...(parsed.stock !== undefined && { stock: parsed.stock }),
        ...(parsed.categoryId !== undefined && { categoryId: parsed.categoryId }),
        ...(parsed.status !== undefined && { status: parsed.status }),
        ...(newImageUrl !== undefined && { imageUrl: newImageUrl }),
      },
      include: { category: { select: { id: true, name: true } } },
    });

    if (newImageUrl && currentProduct.imageUrl) {
      await deleteImage(currentProduct.imageUrl);
    }

    return NextResponse.json(updatedProduct);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("ADMIN UPDATE PRODUCT ERROR:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

// ADMIN DELETE product (archives safely if referenced by historical orders)
export async function DELETE(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        imageUrl: true,
        _count: { select: { orderitem: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (product._count.orderitem > 0) {
      await prisma.product.update({
        where: { id },
        data: { status: "ARCHIVED" },
      });
      return NextResponse.json({
        message: "Product archived because it exists in historical orders",
        archived: true,
      });
    }

    await prisma.product.delete({ where: { id } });

    if (product.imageUrl) {
      await deleteImage(product.imageUrl);
    }

    return NextResponse.json({ message: "Product deleted" });
  } catch (error) {
    console.error("ADMIN DELETE PRODUCT ERROR:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
