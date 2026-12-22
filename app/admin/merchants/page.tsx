import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import MerchantsClient from "./MerchantsClient";

export default async function AdminMerchantsPage() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) redirect("/login");

  const merchants = await prisma.merchantProfile.findMany({
    include: {
      user: { select: SAFE_USER_SELECT },
      store: {
        include: {
          _count: { select: { products: true, merchantOrders: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized = merchants.map((m) => ({
    id: m.id,
    businessName: m.businessName,
    businessEmail: m.businessEmail,
    businessPhone: m.businessPhone,
    taxId: m.taxId,
    description: m.description,
    status: m.status,
    rejectionReason: m.rejectionReason,
    createdAt: m.createdAt.toISOString(),
    user: {
      id: m.user.id,
      email: m.user.email,
      firstName: m.user.firstName,
      lastName: m.user.lastName,
      phoneNumber: m.user.phoneNumber,
    },
    store: m.store
      ? {
          id: m.store.id,
          name: m.store.name,
          slug: m.store.slug,
          status: m.store.status,
          city: m.store.city,
          address: m.store.address,
          productCount: m.store._count.products,
          orderCount: m.store._count.merchantOrders,
        }
      : null,
  }));

  return <MerchantsClient initialMerchants={serialized} />;
}
