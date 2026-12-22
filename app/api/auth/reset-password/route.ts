import crypto from "crypto";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validators/auth.schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`rp:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();

    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= now) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      // Atomic single-use claim to prevent race-condition reuse
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count === 0) {
        throw new Error("TOKEN_ALREADY_USED");
      }

      await tx.user.update({
        where: { id: record.userId },
        data: { password: hashedPassword },
      });

      // Invalidate any other outstanding reset tokens for this user
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorId: record.userId,
          action: "PASSWORD_RESET_COMPLETED",
          entityType: "user",
          entityId: record.userId,
        },
      });
    });

    return NextResponse.json({
      message: "Your password has been reset successfully. You can now sign in.",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    if (err instanceof Error && err.message === "TOKEN_ALREADY_USED") {
      return NextResponse.json(
        { error: "This password reset link has already been used." },
        { status: 400 }
      );
    }
    console.error("RESET PASSWORD ERROR:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
