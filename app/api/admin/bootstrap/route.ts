import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
  const expectedSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  const providedSecret = req.headers.get("x-bootstrap-secret");

  if (!expectedSecret || !providedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expectedBuf = Buffer.from(expectedSecret);
  const providedBuf = Buffer.from(providedSecret);
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!email || !password) {
    return NextResponse.json(
      { error: "Default admin environment variables are not configured" },
      { status: 500 }
    );
  }

  const exists = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (exists) {
    return NextResponse.json({ message: "Admin already exists" });
  }

  await prisma.user.create({
    data: {
      email,
      password: await bcrypt.hash(password, 12),
      role: "ADMIN",
      isActive: true,
    },
  });

  return NextResponse.json({ message: "Admin created successfully" }, { status: 201 });
}
