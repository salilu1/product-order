import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { merchantRegisterSchema } from "@/lib/validators/auth.schema";
import { registerMerchantAccount } from "@/lib/services/merchant.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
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
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "Email address is already registered" },
        { status: 409 }
      );
    }
    console.error("MERCHANT REGISTER ERROR:", err);
    return NextResponse.json(
      { error: "Merchant registration failed" },
      { status: 500 }
    );
  }
}
