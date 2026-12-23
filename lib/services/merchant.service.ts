import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import type { merchant_status, store_status } from "@prisma/client";

async function generateUniqueStoreSlug(
  storeName: string,
  excludeStoreId?: string
): Promise<string> {
  const base = slugify(storeName) || "store";
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.store.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeStoreId) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export type BusinessStoreInput = {
  businessName: string;
  storeName: string;
  storeDescription: string;
  businessEmail: string;
  businessPhone: string;
  city: string;
  address: string;
  taxId?: string;
};

/**
 * Guest registration: atomically creates User (MERCHANT), MerchantProfile (PENDING),
 * and Store (PENDING).
 */
export async function registerMerchantAccount(
  input: BusinessStoreInput & {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    password: string;
  }
) {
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
        businessEmail: input.businessEmail,
        businessPhone: input.businessPhone,
        taxId: input.taxId || null,
        description: input.storeDescription,
        status: "PENDING",
      },
    });

    const store = await tx.store.create({
      data: {
        merchantProfileId: merchantProfile.id,
        name: input.storeName,
        slug: storeSlug,
        description: input.storeDescription,
        contactEmail: input.businessEmail,
        contactPhone: input.businessPhone,
        city: input.city,
        address: input.address,
        status: "PENDING",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "MERCHANT_REGISTERED",
        entityType: "merchantProfile",
        entityId: merchantProfile.id,
        metadata: { storeId: store.id, storeName: store.name, mode: "guest" },
      },
    });

    return { user, merchantProfile, store };
  });
}

/**
 * Authenticated CUSTOMER onboarding (or REJECTED merchant reapplication):
 * Links a MerchantProfile (PENDING) and Store (PENDING) to the existing user
 * without creating another user or overwriting personal account fields.
 */
export async function submitMerchantApplicationForExistingUser(
  userId: string,
  input: BusinessStoreInput
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      merchantProfile: {
        include: { store: true },
      },
    },
  });

  if (!user || !user.isActive) {
    throw new Error("UNAUTHORIZED");
  }

  if (user.role === "ADMIN") {
    throw new Error("ADMIN_FORBIDDEN");
  }

  // Reapplication flow when previously REJECTED
  if (user.merchantProfile) {
    if (user.merchantProfile.status !== "REJECTED") {
      throw new Error("MERCHANT_ALREADY_EXISTS");
    }

    const storeSlug = await generateUniqueStoreSlug(
      input.storeName,
      user.merchantProfile.store?.id
    );

    return prisma.$transaction(async (tx) => {
      const merchantProfile = await tx.merchantProfile.update({
        where: { id: user.merchantProfile!.id },
        data: {
          businessName: input.businessName,
          businessEmail: input.businessEmail,
          businessPhone: input.businessPhone,
          taxId: input.taxId || null,
          description: input.storeDescription,
          status: "PENDING",
          rejectionReason: null,
          reviewedAt: null,
          reviewedById: null,
        },
      });

      const store = user.merchantProfile!.store
        ? await tx.store.update({
            where: { id: user.merchantProfile!.store.id },
            data: {
              name: input.storeName,
              slug: storeSlug,
              description: input.storeDescription,
              contactEmail: input.businessEmail,
              contactPhone: input.businessPhone,
              city: input.city,
              address: input.address,
              status: "PENDING",
            },
          })
        : await tx.store.create({
            data: {
              merchantProfileId: merchantProfile.id,
              name: input.storeName,
              slug: storeSlug,
              description: input.storeDescription,
              contactEmail: input.businessEmail,
              contactPhone: input.businessPhone,
              city: input.city,
              address: input.address,
              status: "PENDING",
            },
          });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "MERCHANT_REAPPLIED",
          entityType: "merchantProfile",
          entityId: merchantProfile.id,
          metadata: { storeId: store.id, storeName: store.name },
        },
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
        merchantProfile,
        store,
      };
    });
  }

  if (user.role !== "CUSTOMER") {
    throw new Error("MERCHANT_ALREADY_EXISTS");
  }

  const storeSlug = await generateUniqueStoreSlug(input.storeName);

  return prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: { role: "MERCHANT" },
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
        businessEmail: input.businessEmail,
        businessPhone: input.businessPhone,
        taxId: input.taxId || null,
        description: input.storeDescription,
        status: "PENDING",
      },
    });

    const store = await tx.store.create({
      data: {
        merchantProfileId: merchantProfile.id,
        name: input.storeName,
        slug: storeSlug,
        description: input.storeDescription,
        contactEmail: input.businessEmail,
        contactPhone: input.businessPhone,
        city: input.city,
        address: input.address,
        status: "PENDING",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "MERCHANT_REGISTERED",
        entityType: "merchantProfile",
        entityId: merchantProfile.id,
        metadata: {
          storeId: store.id,
          storeName: store.name,
          mode: "existing_customer",
        },
      },
    });

    return { user: updatedUser, merchantProfile, store };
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
