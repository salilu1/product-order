"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Store, ShoppingBag } from "lucide-react";

export function Footer() {
  const pathname = usePathname();

  if (
    pathname.startsWith("/admin") ||
    (pathname.startsWith("/merchant") && pathname !== "/merchant/register")
  ) {
    return null;
  }

  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <Link
            href="/"
            className="text-xl font-black tracking-tight text-slate-900"
          >
            Merkato<span className="text-teal-600">.</span>
          </Link>
          <p className="text-sm text-slate-500 leading-relaxed">
            Ethiopia&apos;s multi-vendor marketplace connecting independent
            merchants with customers through unified Chapa-powered checkout.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Marketplace
          </p>
          <ul className="space-y-2 text-slate-600 font-medium">
            <li>
              <Link href="/" className="hover:text-teal-700 transition">
                Browse Catalog
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-teal-700 transition">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-teal-700 transition">
                Track Orders
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Sellers & Company
          </p>
          <ul className="space-y-2 text-slate-600 font-medium">
            <li>
              <Link
                href="/merchant/register"
                className="hover:text-teal-700 transition"
              >
                Sell on Merkato
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-teal-700 transition">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-teal-700 transition">
                Customer Support
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Trusted Platform
          </p>
          <div className="space-y-2 text-xs text-slate-600">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldCheck size={15} className="text-teal-700" />
              Verified Chapa Payments (ETB)
            </p>
            <p className="flex items-center gap-2 font-semibold">
              <Store size={15} className="text-teal-700" />
              Approved Independent Stores
            </p>
            <p className="flex items-center gap-2 font-semibold">
              <ShoppingBag size={15} className="text-teal-700" />
              Per-Merchant Order Tracking
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 py-5 px-4 sm:px-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Merkato Multi-Vendor Marketplace. All rights reserved.
      </div>
    </footer>
  );
}
