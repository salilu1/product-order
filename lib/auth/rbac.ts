import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth/auth-options";
import { prisma } from "@/lib/prisma";
import type { merchant_status, store_status } from "@prisma/client";
import type { AppRole } from "@/types/next-auth";

export type AuthUser = {
  id: string;
  email: string;
  role: AppRole;
  firstName: string | null;
  lastName: string | null;
};

export type AuthResult = {
  user: AuthUser;
};

export type MerchantAuthResult = {
  user: AuthUser;
  merchantProfile: {
    id: string;
    businessName: string;
    status: merchant_status;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    status: store_status;
  } | null;
};

export function isAuthError(result: unknown): result is NextResponse {
  return result instanceof NextResponse;
}

/**
 * Verifies the user has a valid server-side session AND is still active in DB.
 * Returns `{ user }` or a 401/403 `NextResponse`.
 */
export async function requireAuth(
  allowedRole?: AppRole | AppRole[]
): Promise<AuthResult | NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Always read fresh role & active status from PostgreSQL so suspensions and
  // role changes take effect immediately (never trust stale JWT claims alone).
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      firstName: true,
      lastName: true,
      isActive: true,
    },
  });

  if (!dbUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!dbUser.isActive) {
    return NextResponse.json({ error: "Account is deactivated" }, { status: 403 });
  }

  const user: AuthUser = {
    id: dbUser.id,
    email: dbUser.email,
    role: dbUser.role as AppRole,
    firstName: dbUser.firstName,
    lastName: dbUser.lastName,
  };

  if (allowedRole) {
    const roles = Array.isArray(allowedRole) ? allowedRole : [allowedRole];
    if (!roles.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return { user };
}

export async function requireRole(
  roles: AppRole[]
): Promise<AuthResult | NextResponse> {
  return requireAuth(roles);
}

export async function requireAdmin(): Promise<AuthResult | NextResponse> {
  return requireAuth("ADMIN");
}

export async function requireCustomer(): Promise<AuthResult | NextResponse> {
  return requireAuth("CUSTOMER");
}

/**
 * Requires an authenticated MERCHANT and returns their live merchantProfile + store.
 * Optionally requires APPROVED merchant status and ACTIVE store status.
 */
export async function requireMerchant(options?: {
  requireApproved?: boolean;
}): Promise<MerchantAuthResult | NextResponse> {
  const auth = await requireAuth("MERCHANT");
  if (isAuthError(auth)) return auth;

  const merchantProfile = await prisma.merchantProfile.findUnique({
    where: { userId: auth.user.id },
    select: {
      id: true,
      businessName: true,
      status: true,
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
        },
      },
    },
  });

  if (!merchantProfile) {
    return NextResponse.json(
      { error: "Merchant profile not found" },
      { status: 403 }
    );
  }

  if (options?.requireApproved) {
    if (merchantProfile.status !== "APPROVED") {
      return NextResponse.json(
        {
          error: `Merchant account is ${merchantProfile.status.toLowerCase()}. Approval required.`,
        },
        { status: 403 }
      );
    }

    if (!merchantProfile.store || merchantProfile.store.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Store is not active." },
        { status: 403 }
      );
    }
  }

  return {
    user: auth.user,
    merchantProfile: {
      id: merchantProfile.id,
      businessName: merchantProfile.businessName,
      status: merchantProfile.status,
    },
    store: merchantProfile.store,
  };
}

/**
 * Verifies the authenticated merchant owns the given `storeId`.
 * ADMINs bypass ownership restriction when explicitly permitted.
 */
export async function requireMerchantOwnership(
  targetStoreId: string,
  options?: { allowAdmin?: boolean }
): Promise<AuthResult | MerchantAuthResult | NextResponse> {
  const auth = await requireAuth(
    options?.allowAdmin ? ["MERCHANT", "ADMIN"] : "MERCHANT"
  );
  if (isAuthError(auth)) return auth;

  if (auth.user.role === "ADMIN" && options?.allowAdmin) {
    return auth;
  }

  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;

  if (!merchant.store || merchant.store.id !== targetStoreId) {
    return NextResponse.json(
      { error: "Forbidden: You do not own this store resource" },
      { status: 403 }
    );
  }

  return merchant;
}

/**
 * Public-facing safe user select object (never returns password hashes).
 */
export const SAFE_USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phoneNumber: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;
