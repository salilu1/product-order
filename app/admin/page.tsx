import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  Layers,
  ShoppingCart,
  Users,
  ArrowUpRight,
  Plus,
  Settings,
  Eye,
} from "lucide-react";

export default async function AdminHome() {
  const auth = await requireAuth("ADMIN");
  if (auth instanceof Response) redirect("/login");

  // Fetching all counts in parallel for performance
  const [productsCount, categoriesCount, ordersCount, usersCount] =
    await Promise.all([
      prisma.product.count(),
      prisma.category.count(),
      prisma.order.count(),
      prisma.user.count(),
    ]);

  const stats = [
    {
      label: "Total Products",
      value: productsCount,
      icon: Package,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: "/admin/products",
    },
    {
      label: "Categories",
      value: categoriesCount,
      icon: Layers,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/admin/categories",
    },
    {
      label: "Total Orders",
      value: ordersCount,
      icon: ShoppingCart,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: "/admin/orders",
    },
    {
      label: "Customers",
      value: usersCount,
      icon: Users,
      color: "text-amber-600",
      bg: "bg-amber-50",
      href: "/admin/users",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 p-2 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-slate-500 font-medium">
            Welcome back! Here&apos;s what&apos;s happening today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
          >
            <Eye size={18} /> View Store
          </Link>
          <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-blue-600 transition-all">
            <Settings size={20} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl`}>
                <stat.icon size={24} />
              </div>
              <ArrowUpRight
                className="text-slate-300 group-hover:text-slate-500 transition-colors"
                size={20}
              />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                {stat.label}
              </p>
              <p className="text-3xl font-black text-slate-900 mt-1">
                {stat.value.toLocaleString()}
              </p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Actions Card */}
        <div className="lg:col-span-1 bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl shadow-blue-900/20 relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="text-xl font-bold mb-2">Quick Actions</h3>
            <p className="text-slate-400 text-sm mb-8">
              Speed up your workflow by jumping directly to tasks.
            </p>

            <div className="space-y-3">
              <Link
                href="/admin/products/create"
                className="flex items-center gap-3 w-full bg-white/10 hover:bg-white/20 p-4 rounded-2xl transition-all font-bold text-sm"
              >
                <Plus size={20} className="text-blue-400" /> Add New Product
              </Link>
              <Link
                href="/admin/users/new"
                className="flex items-center gap-3 w-full bg-white/10 hover:bg-white/20 p-4 rounded-2xl transition-all font-bold text-sm"
              >
                <Plus size={20} className="text-emerald-400" /> Register Staff
                Member
              </Link>
            </div>
          </div>
          {/* Background Decoration */}
          <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-blue-600/20 rounded-full blur-3xl group-hover:bg-blue-600/30 transition-all" />
        </div>

        {/* Placeholder for Recent Activity/Orders */}
        <div className="lg:col-span-2 bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-slate-800">
              System Information
            </h3>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-full uppercase tracking-widest">
              Live
            </span>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                <div>
                  <p className="text-sm font-bold text-slate-700">
                    Database Status
                  </p>
                  <p className="text-xs text-slate-500">
                    Connected to Merkato DB
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-slate-400">v1.0.4</span>
            </div>

            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
              <h4 className="text-blue-800 font-bold mb-1 italic text-sm">
                Pro Tip:
              </h4>
              <p className="text-blue-600 text-sm leading-relaxed">
                You can now search for products by name or filter by category
                directly from the Products page!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
