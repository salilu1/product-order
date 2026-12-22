import { prisma } from "./prisma";
import bcrypt from "bcrypt";

export async function ensureAdmin() {
  const adminEmail = process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD must be configured"
    );
  }

  const adminExists = await prisma.user.findUnique({
    where: { email: adminEmail },
    select: { id: true },
  });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        role: "ADMIN",
        isActive: true,
      },
    });
  }
}
