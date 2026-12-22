import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Public active categories list
export async function GET() {
  const categories = await prisma.category.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      _count: {
        select: {
          product: {
            where: {
              status: "ACTIVE",
              store: { status: "ACTIVE", merchantProfile: { status: "APPROVED" } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json(categories);
}
