"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import {
  ShoppingCart,
  LayoutDashboard,
  Menu,
  X,
  LogOut,
  User,
  ChevronDown,
  ShoppingBag,
} from "lucide-react";

export default function Header() {
  const { data: session, status } = useSession();
  const { totalItems } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (status === "loading") return null;

  const isAdmin = session?.user?.role === "ADMIN";
  const userInitial = session?.user?.email?.charAt(0).toUpperCase() || "U";

  const handleLogout = () => signOut({ callbackUrl: "/" });

  return (
    <header className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
        {/* Logo */}
        <Link
          href="/"
          className="text-2xl font-black text-slate-900 tracking-tighter hover:opacity-80 transition-opacity"
        >
          Merkato<span className="text-blue-600">.</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-8 items-center font-bold text-sm text-slate-600">
          <Link
            href="/about"
            className="hover:text-slate-900 transition-colors"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="hover:text-slate-900 transition-colors"
          >
            Contact
          </Link>

          {!session ? (
            <div className="flex items-center gap-3 ml-4">
              <Link
                href="/login"
                className="px-5 py-2.5 rounded-xl hover:bg-slate-50 transition-all"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="bg-slate-900 text-white px-5 py-2.5 rounded-xl hover:bg-black transition-all shadow-lg shadow-slate-200"
              >
                Register
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-6">
              {/* Cart Icon (Only for customers) */}
              {!isAdmin && (
                <Link
                  href="/cart"
                  className="relative p-2 text-slate-700 hover:bg-slate-50 rounded-full transition-all"
                >
                  <ShoppingCart size={22} />
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-black ring-2 ring-white">
                      {totalItems}
                    </span>
                  )}
                </Link>
              )}

              {/* User Account Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 p-1 pr-3 hover:bg-slate-50 rounded-full border border-transparent hover:border-slate-100 transition-all"
                >
                  <div className="w-9 h-9 bg-slate-900 text-white rounded-full flex items-center justify-center text-sm font-black ring-2 ring-slate-100">
                    {userInitial}
                  </div>
                  <ChevronDown
                    size={14}
                    className={`text-slate-400 transition-transform ${isProfileOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Dropdown Menu */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 animate-in fade-in zoom-in-95 duration-200">
                    <div className="px-4 py-3 border-b border-slate-50 mb-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        Signed in as
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {session.user.email}
                      </p>
                    </div>

                    {isAdmin ? (
                      <Link
                        href="/admin"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-all"
                      >
                        <LayoutDashboard size={18} /> Dashboard
                      </Link>
                    ) : (
                      <Link
                        href="/orders"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 rounded-xl transition-all"
                      >
                        <ShoppingBag size={18} /> My Orders
                      </Link>
                    )}

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-all mt-1"
                    >
                      <LogOut size={18} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </nav>

        {/* Mobile Toggle Button */}
        <button
          className="md:hidden p-2 text-slate-700 hover:bg-slate-50 rounded-xl"
          onClick={() => setIsMenuOpen(true)}
        >
          <Menu size={24} />
        </button>
      </div>

      {/* --- MOBILE SIDEBAR --- */}
      <div
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] transition-opacity duration-300 md:hidden ${
          isMenuOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
        onClick={() => setIsMenuOpen(false)}
      />

      <div
        className={`fixed top-0 right-0 h-full w-[85%] max-w-[320px] bg-white z-[70] shadow-2xl transform transition-transform duration-500 ease-[cubic-bezier(0.32,0,0.67,0)] md:hidden ${
          isMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full p-8">
          <div className="flex justify-between items-center mb-10">
            <span className="font-black text-xl">Menu</span>
            <button
              onClick={() => setIsMenuOpen(false)}
              className="p-2 bg-slate-50 rounded-full"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex flex-col gap-5 text-lg font-bold text-slate-800">
            {session && (
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl mb-4">
                <div className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center font-black">
                  {userInitial}
                </div>
                <div className="overflow-hidden">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
                    Account
                  </p>
                  <p className="text-sm truncate text-slate-700">
                    {session.user.email}
                  </p>
                </div>
              </div>
            )}

            <Link href="/" onClick={() => setIsMenuOpen(false)}>
              Home
            </Link>
            <Link href="/about" onClick={() => setIsMenuOpen(false)}>
              About
            </Link>
            <Link href="/contact" onClick={() => setIsMenuOpen(false)}>
              Contact
            </Link>

            <hr className="border-slate-100 my-2" />

            {session ? (
              <>
                {isAdmin ? (
                  <Link
                    href="/admin"
                    onClick={() => setIsMenuOpen(false)}
                    className="text-blue-600"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link href="/orders" onClick={() => setIsMenuOpen(false)}>
                      Orders
                    </Link>
                    <Link href="/cart" onClick={() => setIsMenuOpen(false)}>
                      Cart ({totalItems})
                    </Link>
                  </>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-red-500 mt-4 pt-4 border-t"
                >
                  <LogOut size={20} /> Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-3 pt-4">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-center py-4 rounded-2xl border border-slate-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-center py-4 rounded-2xl bg-slate-900 text-white"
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
