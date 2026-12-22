import crypto from "crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validators/auth.schema";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const GENERIC_SUCCESS_MESSAGE =
  "If an account with that email exists, a password reset link has been prepared.";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`fp:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { email } = forgotPasswordSchema.parse(body);

    const emailLimit = checkRateLimit(`fp:email:${email}`, 5, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests for this email. Please wait." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, firstName: true, isActive: true },
    });

    // Always return generic success to prevent email enumeration
    if (!user || !user.isActive) {
      return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXTAUTH_URL ||
      "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      resetUrl,
      firstName: user.firstName,
    });

    // In local development without an email provider, return the reset link ONLY
    // outside production so developers can test the flow end-to-end safely.
    if (!emailResult.sent && process.env.NODE_ENV === "development") {
      return NextResponse.json({
        message: GENERIC_SUCCESS_MESSAGE,
        devModeNoEmailProvider: true,
        devResetUrl: resetUrl,
      });
    }

    return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid email address" },
        { status: 400 }
      );
    }
    console.error("FORGOT PASSWORD ERROR:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Unable to process password reset request" },
      { status: 500 }
    );
  }
}
