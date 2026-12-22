import { withAuth } from "next-auth/middleware";

export default withAuth({
  callbacks: {
    authorized: ({ token, req }) => {
      const pathname = req.nextUrl.pathname;

      if (pathname === "/merchant/register") {
        return true;
      }

      if (pathname.startsWith("/admin")) {
        return token?.role === "ADMIN";
      }

      if (pathname.startsWith("/merchant")) {
        return token?.role === "MERCHANT" || token?.role === "ADMIN";
      }

      if (
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/orders") ||
        pathname.startsWith("/checkout") ||
        pathname.startsWith("/account")
      ) {
        return !!token;
      }

      return true;
    },
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/orders/:path*",
    "/checkout/:path*",
    "/account/:path*",
    "/merchant/:path*",
    "/admin/:path*",
  ],
};
