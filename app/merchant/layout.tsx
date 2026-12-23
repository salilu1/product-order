"use client";

import { usePathname } from "next/navigation";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const MERCHANT_NAV: NavItem[] = [
  { label: "Overview", href: "/merchant", icon: "dashboard", exact: true },
  { label: "Products", href: "/merchant/products", icon: "products" },
  { label: "Orders", href: "/merchant/orders", icon: "bag" },
  { label: "Store Profile", href: "/merchant/store", icon: "store" },
];

export default function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Public merchant onboarding page renders without the merchant dashboard shell
  if (pathname === "/merchant/register") {
    return <>{children}</>;
  }

  return (
    <DashboardShell
      portalTitle="Merkato"
      portalSubtitle="Merchant Portal"
      homeHref="/merchant"
      navItems={MERCHANT_NAV}
    >
      {children}
    </DashboardShell>
  );
}
