import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import type { merchant_status, store_status } from "@prisma/client";

async function generateUniqueStoreSlug(storeName: string): Promise<string> {
  const base = slugify(storeName) || "store";
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.store.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export async function registerMerchantAccount(input: {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  businessName: string;
  storeName: string;
  storeDescription?: string;
  businessEmail?: string;
  businessPhone?: string;
  taxId?: string;
  city?: string;
  address?: string;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);
  const storeSlug = await generateUniqueStoreSlug(input.storeName);

  return prisma.$transaction(async (tx) => {
    // Self-registration ALWAYS creates PENDING merchant & PENDING store
    // (cannot escalate to APPROVED or ADMIN).
    const user = await tx.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        firstName: input.firstName,
        lastName: input.lastName,
        phoneNumber: input.phoneNumber,
        role: "MERCHANT",
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    const merchantProfile = await tx.merchantProfile.create({
      data: {
        userId: user.id,
        businessName: input.businessName,
        businessEmail: input.businessEmail || normalizedEmail,
        businessPhone: input.businessPhone || input.phoneNumber,
        taxId: input.taxId || null,
        description: input.storeDescription || null,
        status: "PENDING",
      },
    });

    const store = await tx.store.create({
      data: {
        merchantProfileId: merchantProfile.id,
        name: input.storeName,
        slug: storeSlug,
        description: input.storeDescription || null,
        contactEmail: input.businessEmail || normalizedEmail,
        contactPhone: input.businessPhone || input.phoneNumber,
        city: input.city || null,
        address: input.address || null,
        status: "PENDING",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "MERCHANT_REGISTERED",
        entityType: "merchantProfile",
        entityId: merchantProfile.id,
        metadata: { storeId: store.id, storeName: store.name },
      },
    });

    return { user, merchantProfile, store };
  });
}

export async function reviewMerchantApplication(params: {
  merchantProfileId: string;
  adminId: string;
  status: merchant_status;
  rejectionReason?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.merchantProfile.findUnique({
      where: { id: params.merchantProfileId },
      include: { store: true },
    });

    if (!existing) {
      throw new Error("NOT_FOUND");
    }

    const updatedProfile = await tx.merchantProfile.update({
      where: { id: existing.id },
      data: {
        status: params.status,
        rejectionReason:
          params.status === "REJECTED" || params.status === "SUSPENDED"
            ? params.rejectionReason || null
            : null,
        reviewedAt: new Date(),
        reviewedById: params.adminId,
      },
    });

    // Synchronize store activation status with merchant approval state
    if (existing.store) {
      let nextStoreStatus: store_status = existing.store.status;
      if (params.status === "APPROVED") nextStoreStatus = "ACTIVE";
      else if (params.status === "SUSPENDED") nextStoreStatus = "SUSPENDED";
      else if (params.status === "REJECTED") nextStoreStatus = "INACTIVE";
      else if (params.status === "PENDING") nextStoreStatus = "PENDING";

      await tx.store.update({
        where: { id: existing.store.id },
        data: { status: nextStoreStatus },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: params.adminId,
        action: `MERCHANT_${params.status}`,
        entityType: "merchantProfile",
        entityId: existing.id,
        metadata: {
          previousStatus: existing.status,
          nextStatus: params.status,
          rejectionReason: params.rejectionReason ?? null,
        },
      },
    });

    return updatedProfile;
  });
}
