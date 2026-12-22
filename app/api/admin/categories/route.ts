import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { createCategorySchema } from "@/lib/validators/category";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";

// ADMIN list all categories with product counts
export async function GET() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const categories = await prisma.category.findMany({
    include: { _count: { select: { product: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(categories);
}

// ADMIN create category
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const data = createCategorySchema.parse(body);
    const slug = slugify(data.name);

    if (!slug) {
      return NextResponse.json(
        { error: "Invalid category name" },
        { status: 400 }
      );
    }

    const exists = await prisma.category.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (exists) {
      return NextResponse.json(
        { error: "Category already exists" },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        status: data.status ?? "ACTIVE",
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("CREATE CATEGORY ERROR:", err);
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
}
