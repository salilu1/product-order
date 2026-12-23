import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";
import { prisma } from "@/lib/prisma";
import MerchantRegisterClient, {
  type OnboardingProps,
} from "./MerchantRegisterClient";

export const dynamic = "force-dynamic";

export default async function MerchantRegisterPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return <MerchantRegisterClient state={{ mode: "guest" }} />;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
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

  if (!dbUser || !dbUser.isActive) {
    return <MerchantRegisterClient state={{ mode: "guest" }} />;
  }

  if (dbUser.role === "ADMIN") {
    return <MerchantRegisterClient state={{ mode: "admin" }} />;
  }

  if (dbUser.merchantProfile) {
    const mp = dbUser.merchantProfile;
    const state: OnboardingProps = {
      mode: "merchant",
      status: mp.status,
      businessName: mp.businessName,
      storeName: mp.store?.name ?? mp.businessName,
      rejectionReason: mp.rejectionReason,
      prefill: {
        businessName: mp.businessName,
        storeName: mp.store?.name ?? "",
        storeDescription: mp.store?.description ?? mp.description ?? "",
        businessEmail: mp.store?.contactEmail ?? mp.businessEmail ?? "",
        businessPhone: mp.store?.contactPhone ?? mp.businessPhone ?? "",
        taxId: mp.taxId ?? "",
        city: mp.store?.city ?? "",
        address: mp.store?.address ?? "",
      },
    };
    return <MerchantRegisterClient state={state} />;
  }

  return (
    <MerchantRegisterClient
      state={{
        mode: "customer",
        user: {
          email: dbUser.email,
          firstName: dbUser.firstName,
          lastName: dbUser.lastName,
        },
      }}
    />
  );
}
