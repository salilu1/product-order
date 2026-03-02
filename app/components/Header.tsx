"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { ShoppingCart, LayoutDashboard, Menu, X, LogOut } from "lucide-react";

export default function Header() {
  const { data: session, status } = useSession();
  const { totalItems } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (status === "loading") return null;

  const isAdmin = session?.user?.role === "ADMIN";

  const handleLogout = () => {
    signOut({ callbackUrl: "/" });
  };

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="border-b bg-white sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
        {/* Logo */}
        <Link
          href="/"
          className="text-xl font-black text-blue-600 tracking-tight"
        >
          Merkato Gebeya
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-6 items-center font-semibold text-slate-700">
          <Link href="/about" className="hover:text-blue-600 transition-colors">
            About
          </Link>
          <Link
            href="/contact"
            className="hover:text-blue-600 transition-colors"
          >
            Contact
          </Link>

          {!session ? (
            <>
              <Link
                href="/login"
                className="hover:text-blue-600 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="hover:text-blue-600 flex items-center gap-1"
                >
                  <LayoutDashboard size={20} /> Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/orders"
                    className="hover:text-blue-600 transition-colors"
                  >
                    My Orders
                  </Link>
                  <Link
                    href="/cart"
                    className="relative p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <ShoppingCart size={24} />
                    {totalItems > 0 && (
                      <span className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
                        {totalItems}
                      </span>
                    )}
                  </Link>
                </>
              )}
              <button
                onClick={handleLogout}
                className="text-red-500 hover:text-red-700 font-bold ml-2"
              >
                Logout
              </button>
            </>
          )}
        </nav>

        {/* Mobile Toggle Button */}
        <button
          className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          onClick={() => setIsMenuOpen(true)}
        >
          <Menu size={28} />
        </button>
      </div>

      {/* --- MOBILE SIDEBAR --- */}

      {/* Background Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] transition-opacity duration-300 md:hidden ${
          isMenuOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
        onClick={closeMenu}
      />

      {/* Slide-in Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-3/4 max-w-[300px] bg-white z-[70] shadow-2xl transform transition-transform duration-300 ease-in-out md:hidden ${
          isMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full p-6">
          {/* Close Button */}
          <div className="flex justify-end mb-8">
            <button
              onClick={closeMenu}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-full"
            >
              <X size={28} />
            </button>
          </div>

          {/* Sidebar Links */}
          <div className="flex flex-col gap-6 font-bold text-slate-800 text-lg">
            <Link href="/" onClick={closeMenu}>
              Home
            </Link>
            <Link href="/about" onClick={closeMenu}>
              About
            </Link>
            <Link href="/contact" onClick={closeMenu}>
              Contact
            </Link>

            <hr className="border-slate-100" />

            {session ? (
              <>
                {isAdmin ? (
                  <Link
                    href="/admin"
                    onClick={closeMenu}
                    className="flex items-center gap-2 text-blue-600"
                  >
                    <LayoutDashboard size={22} /> Dashboard
                  </Link>
                ) : (
                  <>
                    <Link href="/orders" onClick={closeMenu}>
                      My Orders
                    </Link>
                    <Link
                      href="/cart"
                      onClick={closeMenu}
                      className="flex items-center justify-between"
                    >
                      Cart
                      {totalItems > 0 && (
                        <span className="bg-blue-600 text-white px-3 py-0.5 rounded-full text-sm">
                          {totalItems}
                        </span>
                      )}
                    </Link>
                  </>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-red-500 mt-4 border-t pt-6"
                >
                  <LogOut size={22} /> Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-4 mt-4">
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="text-center py-3 rounded-xl border border-slate-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="text-center py-3 rounded-xl bg-blue-600 text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
