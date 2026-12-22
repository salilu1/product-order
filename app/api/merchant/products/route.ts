import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { createProductSchema } from "@/lib/validators/product";
import { uploadImage } from "@/lib/supabase";
import { slugify } from "@/lib/slug";

// GET merchant's OWN products only (paginated + filtered)
export async function GET(req: Request) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;

  if (!merchant.store) {
    return NextResponse.json({ data: [], meta: { total: 0, page: 1, lastPage: 1 } });
  }

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim() || undefined;
  const status = url.searchParams.get("status") || undefined;
  const categoryId = url.searchParams.get("categoryId") || undefined;
  const lowStock = url.searchParams.get("lowStock") === "true";
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(url.searchParams.get("limit") || "20", 10) || 20)
  );
  const skip = (page - 1) * limit;

  const where = {
    storeId: merchant.store.id,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { sku: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(status && ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"].includes(status)
      ? { status: status as "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED" }
      : {}),
    ...(categoryId && { categoryId }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  const data = lowStock ? products.filter((p) => p.stock <= p.lowStockThreshold) : products;

  return NextResponse.json({
    data,
    meta: {
      total: lowStock ? data.length : total,
      page,
      lastPage: Math.max(1, Math.ceil((lowStock ? data.length : total) / limit)),
    },
  });
}

// POST create product strictly scoped to the merchant's own store
export async function POST(req: Request) {
  const merchant = await requireMerchant({ requireApproved: true });
  if (isAuthError(merchant)) return merchant;

  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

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

    const category = await prisma.category.findFirst({
      where: { id: parsed.categoryId, status: "ACTIVE" },
      select: { id: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Selected category is inactive or not found" },
        { status: 400 }
      );
    }

    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);
    const singleImage = formData.get("image");
    if (imageFiles.length === 0 && singleImage instanceof File && singleImage.size > 0) {
      imageFiles.push(singleImage);
    }

    if (imageFiles.length === 0) {
      return NextResponse.json(
        { error: "At least one product image is required" },
        { status: 400 }
      );
    }

    const uploadedUrls = await Promise.all(
      imageFiles.slice(0, 8).map((file) => uploadImage(file, `stores/${merchant.store!.id}`))
    );

    const uniqueSlug = `${slugify(parsed.name) || "product"}-${Date.now().toString(36)}`;

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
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
          imageUrl: uploadedUrls[0],
          status: parsed.status ?? "ACTIVE",
          categoryId: parsed.categoryId,
          storeId: merchant.store!.id,
          images: {
            create: uploadedUrls.map((url, idx) => ({
              url,
              altText: parsed.name,
              sortOrder: idx,
              isPrimary: idx === 0,
            })),
          },
        },
        include: {
          category: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });

      if (parsed.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            type: "INITIAL",
            quantityChange: parsed.stock,
            previousStock: 0,
            newStock: parsed.stock,
            reason: "Initial inventory on product creation",
            performedById: merchant.user.id,
          },
        });
      }

      return created;
    });

    return NextResponse.json(product, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }
    console.error("MERCHANT CREATE PRODUCT ERROR:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 400 }
    );
  }
}
