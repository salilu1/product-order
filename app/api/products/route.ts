import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search")?.trim() || undefined;
    const categoryId = url.searchParams.get("categoryId") || undefined;
    const storeId = url.searchParams.get("storeId") || undefined;

    const minRaw = url.searchParams.get("minPrice");
    const maxRaw = url.searchParams.get("maxPrice");
    const minPrice = minRaw !== null && minRaw !== "" ? Number(minRaw) : undefined;
    const maxPrice = maxRaw !== null && maxRaw !== "" ? Number(maxRaw) : undefined;

    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      60,
      Math.max(1, Number.parseInt(url.searchParams.get("limit") || "20", 10) || 20)
    );
    const skip = (page - 1) * limit;

    const sort = url.searchParams.get("sort") || "newest";
    let orderBy: Prisma.productOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "name_asc") orderBy = { name: "asc" };

    const priceFilter: Prisma.DecimalFilter = {};
    if (minPrice !== undefined && Number.isFinite(minPrice) && minPrice >= 0) {
      priceFilter.gte = minPrice;
    }
    if (maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice >= 0) {
      priceFilter.lte = maxPrice;
    }

    const andConditions: Prisma.productWhereInput[] = [
      { status: "ACTIVE" },
      { store: { status: "ACTIVE", merchantProfile: { status: "APPROVED" } } },
    ];

    if (search) {
      andConditions.push({
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      });
    }
    if (categoryId) andConditions.push({ categoryId });
    if (storeId) andConditions.push({ storeId });
    if (Object.keys(priceFilter).length > 0) {
      andConditions.push({ price: priceFilter });
    }

    const where: Prisma.productWhereInput = { AND: andConditions };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          store: { select: { id: true, name: true, slug: true, logoUrl: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      data: products,
      meta: {
        total,
        page,
        lastPage: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Products API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
