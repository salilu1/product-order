"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import {
  ShoppingCart,
  LayoutDashboard,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ShoppingBag,
  User as UserIcon,
} from "lucide-react";

export default function Header() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { totalItems } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown when clicking outside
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

  // Hide storefront header inside dedicated dashboard shells (except public merchant registration)
  if (
    pathname.startsWith("/admin") ||
    (pathname.startsWith("/merchant") && pathname !== "/merchant/register")
  ) {
    return null;
  }

  if (status === "loading") {
    return (
      <header className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50 h-16" />
    );
  }

  const isAdmin = session?.user?.role === "ADMIN";
  const isMerchant = session?.user?.role === "MERCHANT";
  const showSellOnMerkato = !session || (!isAdmin && !isMerchant);
  const userInitial = session?.user?.email?.charAt(0).toUpperCase() || "U";

  const handleLogout = () => signOut({ callbackUrl: "/" });

  // Helper to check if link is active
  const isActive = (path: string) => pathname === path;

  return (
    <header className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center px-4 py-3.5 md:py-4">
        {/* Logo */}
        <Link
          href="/"
          className="text-2xl font-black text-slate-900 tracking-tighter hover:opacity-90 transition"
        >
          Merkato<span className="text-teal-600">.</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex gap-6 items-center font-bold text-sm text-slate-600"
        >
          <Link
            href="/"
            className={`transition ${
              isActive("/") ? "text-teal-700" : "hover:text-teal-700"
            }`}
          >
            Marketplace
          </Link>
          <Link
            href="/about"
            className={`transition ${
              isActive("/about") ? "text-teal-700" : "hover:text-teal-700"
            }`}
          >
            About
          </Link>
          <Link
            href="/contact"
            className={`transition ${
              isActive("/contact") ? "text-teal-700" : "hover:text-teal-700"
            }`}
          >
            Contact
          </Link>
          {showSellOnMerkato && (
            <Link
              href="/merchant/register"
              className={`transition ${
                isActive("/merchant/register")
                  ? "text-teal-700"
                  : "text-teal-700 hover:text-teal-800"
              }`}
            >
              Sell on Merkato
            </Link>
          )}

          {!session ? (
            <div className="flex items-center gap-2.5 ml-2">
              <Link
                href="/login"
                className={`px-4 py-2 rounded-xl transition ${
                  isActive("/login")
                    ? "bg-teal-50 text-teal-800 border border-teal-200"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white transition"
              >
                Register
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              {/* Cart Icon */}
              {!isAdmin && !isMerchant && (
                <Link
                  href="/cart"
                  aria-label="Shopping cart"
                  className={`relative p-2 rounded-full transition ${
                    isActive("/cart")
                      ? "text-teal-700 bg-teal-50"
                      : "text-slate-700 hover:text-teal-700 hover:bg-slate-100"
                  }`}
                >
                  <ShoppingCart size={20} />
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-teal-700 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-black ring-2 ring-white">
                      {totalItems}
                    </span>
                  )}
                </Link>
              )}

              {/* User Profile Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 p-1 pr-3 hover:bg-slate-50 rounded-full border border-transparent hover:border-slate-200 transition-all duration-200 active:scale-95"
                >
                  <div className="w-9 h-9 bg-slate-900 text-white rounded-full flex items-center justify-center text-sm font-black ring-2 ring-slate-100">
                    {userInitial}
                  </div>
                  <ChevronDown
                    size={14}
                    className={`text-slate-400 transition-transform ${isProfileOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 animate-in fade-in zoom-in-95 duration-150 origin-top-right">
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
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-bold transition-all duration-200 ${
                          isActive("/admin")
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-700 hover:bg-blue-50 hover:text-blue-600 active:scale-95 rounded-xl"
                        }`}
                      >
                        <LayoutDashboard size={18} /> Admin Dashboard
                      </Link>
                    ) : isMerchant ? (
                      <Link
                        href="/merchant"
                        onClick={() => setIsProfileOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-bold transition-all duration-200 ${
                          isActive("/merchant")
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-700 hover:bg-blue-50 hover:text-blue-600 active:scale-95 rounded-xl"
                        }`}
                      >
                        <LayoutDashboard size={18} /> Merchant Portal
                      </Link>
                    ) : (
                      <>
                        <Link
                          href="/orders"
                          onClick={() => setIsProfileOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 text-sm font-bold transition-all duration-200 ${
                            isActive("/orders")
                              ? "bg-slate-100 text-slate-900"
                              : "text-slate-700 hover:bg-slate-50 active:scale-95 rounded-xl"
                          }`}
                        >
                          <ShoppingBag size={18} /> My Orders
                        </Link>
                        <Link
                          href="/account"
                          onClick={() => setIsProfileOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 text-sm font-bold transition-all duration-200 ${
                            isActive("/account")
                              ? "bg-slate-100 text-slate-900"
                              : "text-slate-700 hover:bg-slate-50 active:scale-95 rounded-xl"
                          }`}
                        >
                          <UserIcon size={18} /> Account & Addresses
                        </Link>
                      </>
                    )}

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 active:scale-95 rounded-xl transition-all duration-200 mt-1"
                    >
                      <LogOut size={18} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </nav>

        {/* Mobile Toggle */}
        <button
          className="md:hidden p-2 text-slate-700 hover:bg-slate-50 rounded-xl transition-all duration-200 active:scale-95"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      <div
        className={`
          md:hidden overflow-hidden transition-all duration-300 ease-in-out
          ${isMenuOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}
        `}
      >
        <div className="bg-white border-b shadow-sm px-5 pb-6 pt-3">
          {session && (
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl mb-5">
              <div className="w-11 h-11 bg-slate-900 text-white rounded-full flex items-center justify-center font-black text-lg">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-400 uppercase tracking-wider">
                  Account
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {session.user.email}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 font-medium text-slate-800">
            <Link
              href="/"
              onClick={() => setIsMenuOpen(false)}
              className={`py-3 px-4 rounded-xl transition-all duration-200 ${
                isActive("/")
                  ? "bg-blue-50 text-blue-600 font-semibold"
                  : "hover:bg-blue-50 hover:text-blue-600 active:scale-95"
              }`}
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setIsMenuOpen(false)}
              className={`py-3 px-4 rounded-xl transition-all duration-200 ${
                isActive("/about")
                  ? "bg-blue-50 text-blue-600 font-semibold"
                  : "hover:bg-blue-50 hover:text-blue-600 active:scale-95"
              }`}
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={() => setIsMenuOpen(false)}
              className={`py-3 px-4 rounded-xl transition-all duration-200 ${
                isActive("/contact")
                  ? "bg-teal-50 text-teal-700 font-semibold"
                  : "hover:bg-slate-100 hover:text-teal-700"
              }`}
            >
              Contact
            </Link>
            {showSellOnMerkato && (
              <Link
                href="/merchant/register"
                onClick={() => setIsMenuOpen(false)}
                className={`py-3 px-4 rounded-xl transition-all duration-200 font-semibold ${
                  isActive("/merchant/register")
                    ? "bg-teal-50 text-teal-800"
                    : "text-teal-700 hover:bg-teal-50"
                }`}
              >
                Sell on Merkato
              </Link>
            )}

            <hr className="my-3 border-slate-100" />

            {session ? (
              <>
                {isAdmin ? (
                  <Link
                    href="/admin"
                    onClick={() => setIsMenuOpen(false)}
                    className={`py-3 px-4 rounded-xl transition-all duration-200 font-semibold ${
                      isActive("/admin")
                        ? "bg-blue-50 text-blue-600"
                        : "text-blue-600 hover:bg-blue-50 active:scale-95"
                    }`}
                  >
                    Admin Dashboard
                  </Link>
                ) : isMerchant ? (
                  <Link
                    href="/merchant"
                    onClick={() => setIsMenuOpen(false)}
                    className={`py-3 px-4 rounded-xl transition-all duration-200 font-semibold ${
                      isActive("/merchant")
                        ? "bg-blue-50 text-blue-600"
                        : "text-blue-600 hover:bg-blue-50 active:scale-95"
                    }`}
                  >
                    Merchant Portal
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/orders"
                      onClick={() => setIsMenuOpen(false)}
                      className={`py-3 px-4 rounded-xl transition-all duration-200 ${
                        isActive("/orders")
                          ? "bg-slate-100 text-slate-900 font-semibold"
                          : "hover:bg-blue-50 hover:text-blue-600 active:scale-95"
                      }`}
                    >
                      My Orders
                    </Link>
                    <Link
                      href="/account"
                      onClick={() => setIsMenuOpen(false)}
                      className={`py-3 px-4 rounded-xl transition-all duration-200 ${
                        isActive("/account")
                          ? "bg-slate-100 text-slate-900 font-semibold"
                          : "hover:bg-blue-50 hover:text-blue-600 active:scale-95"
                      }`}
                    >
                      Account & Addresses
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => setIsMenuOpen(false)}
                      className={`py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-between ${
                        isActive("/cart")
                          ? "bg-blue-50 text-blue-600 font-semibold"
                          : "hover:bg-blue-50 hover:text-blue-600 active:scale-95"
                      }`}
                    >
                      <span>Cart</span>
                      {totalItems > 0 && (
                        <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                          {totalItems}
                        </span>
                      )}
                    </Link>
                  </>
                )}

                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="mt-3 py-3 px-4 text-red-600 hover:bg-red-50 active:scale-95 rounded-xl transition-all duration-200 flex items-center gap-2 font-semibold"
                >
                  <LogOut size={18} /> Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-3">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className={`py-3.5 text-center border rounded-xl transition-all duration-200 font-medium ${
                    isActive("/login")
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 hover:bg-blue-50 hover:text-blue-600 active:scale-95"
                  }`}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className={`py-3.5 text-center rounded-xl transition-all duration-200 font-medium ${
                    isActive("/register")
                      ? "bg-blue-800 scale-105"
                      : "bg-blue-900 hover:bg-blue-800 active:scale-95 text-white"
                  }`}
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
