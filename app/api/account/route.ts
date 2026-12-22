import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { updateProfileSchema } from "@/lib/validators/auth.schema";

export async function GET() {
  const auth = await requireAuth(["CUSTOMER", "MERCHANT", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(user);
}

export async function PUT(req: Request) {
  const auth = await requireAuth(["CUSTOMER", "MERCHANT", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const data = updateProfileSchema.parse(body);

    // Strictly update profile fields only — never role or isActive
    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber }),
      },
      select: SAFE_USER_SELECT,
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }
    console.error("PROFILE UPDATE ERROR:", err);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
