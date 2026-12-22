import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      status: "ACTIVE",
      store: { status: "ACTIVE", merchantProfile: { status: "APPROVED" } },
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          logoUrl: true,
          city: true,
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(product);
}
