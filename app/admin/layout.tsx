import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/admin", icon: "dashboard", exact: true },
  { label: "Merchants", href: "/admin/merchants", icon: "merchants" },
  { label: "Products", href: "/admin/products", icon: "products" },
  { label: "Categories", href: "/admin/categories", icon: "categories" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Users", href: "/admin/users", icon: "users" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      portalTitle="Merkato"
      portalSubtitle="Admin Console"
      homeHref="/admin"
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
