import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { adminCreateUserSchema } from "@/lib/validators/auth.schema";
import bcrypt from "bcrypt";

export async function GET() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const users = await prisma.user.findMany({
    select: {
      ...SAFE_USER_SELECT,
      merchantProfile: {
        select: {
          id: true,
          businessName: true,
          status: true,
          store: { select: { id: true, name: true, slug: true, status: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const data = adminCreateUserSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email address is already registered" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        role: data.role,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        phoneNumber: data.phoneNumber ?? null,
        isActive: true,
      },
      select: SAFE_USER_SELECT,
    });

    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid user input" },
        { status: 400 }
      );
    }
    console.error("ADMIN CREATE USER ERROR:", err);
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }
}
