import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import { createProductSchema } from "@/lib/validators/product";
import { uploadImage } from "@/lib/supabase";
import { slugify } from "@/lib/slug";

// ADMIN only product list
export async function GET() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const products = await prisma.product.findMany({
    include: {
      category: { select: { id: true, name: true } },
      store: { select: { id: true, name: true, slug: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(products);
}

// ADMIN create product
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  try {
    const formData = await req.formData();

    const parsed = createProductSchema.parse({
      name: formData.get("name"),
      description: formData.get("description"),
      sku: formData.get("sku") || undefined,
      price: formData.get("price"),
      discountPrice: formData.get("discountPrice") || undefined,
      stock: formData.get("stock"),
      lowStockThreshold: formData.get("lowStockThreshold") || 5,
      categoryId: formData.get("categoryId"),
      status: formData.get("status") || "ACTIVE",
    });

    const storeIdRaw = formData.get("storeId");
    const storeId =
      typeof storeIdRaw === "string" && storeIdRaw.trim() !== ""
        ? storeIdRaw.trim()
        : null;

    if (!storeId) {
      return NextResponse.json(
        { error: "storeId is required — every product must belong to a store" },
        { status: 400 }
      );
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true },
    });
    if (!store) {
      return NextResponse.json({ error: "Store not found" }, { status: 400 });
    }

    const category = await prisma.category.findFirst({
      where: { id: parsed.categoryId, status: "ACTIVE" },
      select: { id: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category is inactive or not found" },
        { status: 400 }
      );
    }

    const image = formData.get("image");
    if (!(image instanceof File) || image.size === 0) {
      return NextResponse.json(
        { error: "Image file is required" },
        { status: 400 }
      );
    }

    const imageUrl = await uploadImage(image, `stores/${storeId}`);
    const uniqueSlug = `${slugify(parsed.name) || "product"}-${Date.now().toString(36)}`;

    const product = await prisma.product.create({
      data: {
        name: parsed.name,
        slug: uniqueSlug,
        sku: parsed.sku || null,
        description: parsed.description,
        price: parsed.price.toFixed(2),
        discountPrice:
          parsed.discountPrice !== null && parsed.discountPrice !== undefined
            ? parsed.discountPrice.toFixed(2)
            : null,
        stock: parsed.stock,
        lowStockThreshold: parsed.lowStockThreshold,
        categoryId: parsed.categoryId,
        storeId,
        status: parsed.status ?? "ACTIVE",
        imageUrl,
        images: {
          create: [{ url: imageUrl, altText: parsed.name, sortOrder: 0, isPrimary: true }],
        },
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("ADMIN UPLOAD ERROR:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid input" },
      { status: 400 }
    );
  }
}
