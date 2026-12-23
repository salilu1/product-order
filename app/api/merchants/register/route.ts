import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { ZodError } from "zod";
import { authOptions } from "@/lib/auth/auth-options";
import {
  businessStoreSchema,
  merchantRegisterSchema,
} from "@/lib/validators/auth.schema";
import {
  registerMerchantAccount,
  submitMerchantApplicationForExistingUser,
} from "@/lib/services/merchant.service";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    // Authenticated flow: derive identity strictly from server-side session
    if (session?.user?.id) {
      const data = businessStoreSchema.parse(body);
      const result = await submitMerchantApplicationForExistingUser(
        session.user.id,
        data
      );

      return NextResponse.json(
        {
          message:
            "Merchant application submitted successfully. Your store is pending admin approval.",
          user: result.user,
          store: {
            id: result.store.id,
            name: result.store.name,
            slug: result.store.slug,
            status: result.store.status,
          },
          merchantStatus: result.merchantProfile.status,
        },
        { status: 201 }
      );
    }

    // Guest flow: requires both Account Owner Details + Business & Store Info
    const data = merchantRegisterSchema.parse(body);
    const result = await registerMerchantAccount(data);

    return NextResponse.json(
      {
        message:
          "Merchant application submitted successfully. Your store is pending admin approval.",
        user: result.user,
        store: {
          id: result.store.id,
          name: result.store.name,
          slug: result.store.slug,
          status: result.store.status,
        },
        merchantStatus: result.merchantProfile.status,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid registration input" },
        { status: 400 }
      );
    }
    if (err instanceof Error) {
      if (err.message === "UNAUTHORIZED") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (err.message === "ADMIN_FORBIDDEN") {
        return NextResponse.json(
          { error: "Administrator accounts cannot register as merchants." },
          { status: 403 }
        );
      }
      if (err.message === "MERCHANT_ALREADY_EXISTS") {
        return NextResponse.json(
          { error: "You already have a merchant application or store." },
          { status: 409 }
        );
      }
      if (err.message === "EMAIL_EXISTS") {
        return NextResponse.json(
          { error: "Email address is already registered. Please sign in first." },
          { status: 409 }
        );
      }
    }

    console.error("MERCHANT REGISTER ERROR:", err);
    return NextResponse.json(
      { error: "Merchant registration failed" },
      { status: 500 }
    );
  }
}
