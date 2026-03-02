"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { ShoppingCart, LayoutDashboard, Menu, X } from "lucide-react";

export default function Header() {
  const { data: session, status } = useSession();
  const { totalItems } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (status === "loading") return null;

  const isAdmin = session?.user?.role === "ADMIN";

  // Redirect to root after logout
  const handleLogout = () => {
    signOut({ callbackUrl: "/" });
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <header className="border-b mb-6 bg-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
        {/* Logo */}
        <Link href="/" className="z-50 text-xl font-black text-blue-600">
          Merkato Gebeya
        </Link>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden z-50 p-2 text-slate-700"
          onClick={toggleMenu}
          aria-label="Toggle Menu"
        >
          {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>

        {/* Navigation Links */}
        <nav
          className={`
          fixed inset-0 bg-gray-500 text- flex flex-col items-center justify-center gap-8 text-xl font-semibold transition-transform duration-300 ease-in-out z-40
          md:static md:flex-row md:h-auto md:bg-transparent md:translate-x-0 md:gap-5 md:text-base md:flex
          ${isMenuOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"}
        `}
        >
          {/* Public Links */}
          <Link
            href="/about"
            onClick={() => setIsMenuOpen(false)}
            className="hover:text-blue-600 transition-colors"
          >
            About
          </Link>
          <Link
            href="/contact"
            onClick={() => setIsMenuOpen(false)}
            className="hover:text-blue-600 transition-colors"
          >
            Contact
          </Link>

          {/* Guest Links */}
          {!session && (
            <>
              <Link
                href="/login"
                onClick={() => setIsMenuOpen(false)}
                className="hover:text-blue-600 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setIsMenuOpen(false)}
                className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Register
              </Link>
            </>
          )}

          {/* Logged In Links */}
          {session && (
            <>
              {!isAdmin && (
                <>
                  <Link
                    href="/orders"
                    onClick={() => setIsMenuOpen(false)}
                    className="hover:text-blue-600 transition-colors"
                  >
                    My Orders
                  </Link>

                  <Link
                    href="/cart"
                    onClick={() => setIsMenuOpen(false)}
                    className="relative group flex items-center justify-center p-2 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    {totalItems > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 bg-blue-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-md">
                        {totalItems}
                      </span>
                    )}
                    <ShoppingCart className="w-6 h-6 text-slate-700 group-hover:text-blue-600" />
                    <span className="md:hidden ml-2">Cart</span>
                  </Link>
                </>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMenuOpen(false)}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1"
                >
                  <LayoutDashboard className="w-5 h-5" /> Dashboard
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="text-red-500 hover:text-red-700 transition-colors font-bold border-2 border-red-500 px-4 py-1 rounded-lg md:border-none md:p-0"
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
