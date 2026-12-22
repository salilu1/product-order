"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Menu,
  X,
  ExternalLink,
  LogOut,
  LayoutDashboard,
  Package,
  Layers,
  ShoppingCart,
  Users,
  Store,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

export type NavIconName =
  | "dashboard"
  | "products"
  | "categories"
  | "orders"
  | "users"
  | "merchants"
  | "store"
  | "bag";

export type NavItem = {
  label: string;
  href: string;
  icon: NavIconName;
  exact?: boolean;
};

const ICON_MAP: Record<NavIconName, React.ComponentType<{ size?: number; className?: string }>> = {
  dashboard: LayoutDashboard,
  products: Package,
  categories: Layers,
  orders: ShoppingCart,
  users: Users,
  merchants: ShieldCheck,
  store: Store,
  bag: ShoppingBag,
};

export function DashboardShell({
  portalTitle,
  portalSubtitle,
  navItems,
  children,
}: {
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isNavActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-black text-sm flex items-center justify-center">
              M
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 leading-none">
                {portalTitle}
              </p>
              <p className="text-[11px] font-semibold text-teal-700 mt-0.5">
                {portalSubtitle}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = isNavActive(item);
            const Icon = ICON_MAP[item.icon];
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800 border border-teal-100"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  size={18}
                  className={active ? "text-teal-700" : "text-slate-400"}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
          {session?.user?.email && (
            <div className="px-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Signed in
              </p>
              <p className="text-xs font-semibold text-slate-700 truncate">
                {session.user.email}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <ExternalLink size={14} />
              Storefront
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-68 min-w-0">
        {/* Top Mobile/Context Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
            >
              <Menu size={18} />
            </button>
            <span className="text-sm font-bold text-slate-700 lg:hidden">
              {portalTitle}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-600 hover:text-teal-700 transition"
            >
              View Marketplace →
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
