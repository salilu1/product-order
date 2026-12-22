import { DefaultSession, DefaultUser } from "next-auth";

export type AppRole = "ADMIN" | "MERCHANT" | "CUSTOMER";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      firstName?: string | null;
      lastName?: string | null;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: AppRole;
    firstName?: string | null;
    lastName?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: AppRole;
    firstName?: string | null;
    lastName?: string | null;
  }
}
