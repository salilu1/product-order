import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { adminUpdateUserSchema } from "@/lib/validators/auth.schema";

type RouteProps = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...SAFE_USER_SELECT,
      merchantProfile: {
        select: {
          id: true,
          businessName: true,
          status: true,
          store: { select: { id: true, name: true, status: true } },
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(user);
}

export async function PUT(req: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const body = await req.json();
    const data = adminUpdateUserSchema.parse(body);

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(data.role !== undefined && { role: data.role }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber }),
      },
      select: SAFE_USER_SELECT,
    });

    await prisma.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: "ADMIN_UPDATE_USER",
        entityType: "user",
        entityId: id,
        metadata: data,
      },
    });

    return NextResponse.json(updatedUser);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    console.error("UPDATE_USER_ERROR:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  if (auth.user.id === id) {
    return NextResponse.json(
      { error: "You cannot delete your own administrator account" },
      { status: 403 }
    );
  }

  try {
    const orderCount = await prisma.order.count({ where: { userId: id } });
    if (orderCount > 0) {
      // Preserve financial/order history by deactivating instead of deleting
      await prisma.user.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        message: "User has existing orders and was deactivated instead of deleted",
        deactivated: true,
      });
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("DELETE_USER_ERROR:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
