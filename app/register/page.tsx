"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowRight,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  ShoppingBag,
  Phone,
} from "lucide-react";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const form = e.currentTarget;

      const firstName = (form.firstName as HTMLInputElement).value.trim();
      const lastName = (form.lastName as HTMLInputElement).value.trim();
      const email = (form.email as HTMLInputElement).value.trim();
      const phoneNumber = (form.phoneNumber as HTMLInputElement).value.trim();
      const password = (form.password as HTMLInputElement).value;

      await axios.post("/api/users/register", {
        firstName,
        lastName,
        email,
        phoneNumber,
        password,
      });

      router.push("/login");
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Registration failed");
      }
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-blue-50 relative overflow-hidden">
      {/* Background Blurs */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-blue-100 rounded-full blur-[160px] opacity-50" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-100 rounded-full blur-[160px] opacity-50" />

      <div className="relative z-10 grid lg:grid-cols-2 min-h-screen">
        {/* LEFT SIDE — CUSTOMER EXPERIENCE */}
        <div className="hidden lg:flex flex-col justify-between p-16">
          {/* Logo */}
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Merkato<span className="text-blue-600">.</span>
            </h1>
          </div>

          {/* Messaging */}
          <div className="max-w-md">
            <div className="flex items-center gap-3 mb-6">
              <ShoppingBag className="text-blue-600" size={28} />
              <span className="text-blue-600 font-semibold uppercase text-sm tracking-wider">
                Customer Account
              </span>
            </div>

            <h2 className="text-5xl font-bold leading-tight text-slate-900">
              Discover Products.
              <br />
              Add to Cart.
              <br />
              Enjoy Shopping.
            </h2>

            <p className="mt-6 text-slate-500 text-lg leading-relaxed">
              Create your account to track orders, save favorites, and
              experience seamless checkout every time.
            </p>
          </div>

          <p className="text-xs uppercase tracking-[0.3em] text-slate-400 font-semibold">
            Fast Checkout · Order Tracking · Secure Payments
          </p>
        </div>

        {/* RIGHT SIDE — REGISTER FORM */}
        <div className="flex items-center justify-center px-6 py-12 lg:px-16">
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="lg:hidden text-center mb-10">
              <h1 className="text-3xl font-black text-slate-900">
                Merkato<span className="text-blue-600">.</span>
              </h1>
              <p className="text-sm text-slate-500 mt-2">
                Create your customer account
              </p>
            </div>

            {/* Glass Card */}
            <div className="bg-white/80 backdrop-blur-2xl border border-white/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] rounded-[2.5rem] p-8 md:p-10">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900">
                  Join Merkato
                </h2>
                <p className="text-slate-500 mt-2 text-sm">
                  It only takes a few seconds to get started
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-medium">
                    {error}
                  </div>
                )}

                {/* Name Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative group">
                    <User
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"
                    />
                    <input
                      name="firstName"
                      type="text"
                      required
                      placeholder="First Name"
                      className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <input
                    name="lastName"
                    type="text"
                    required
                    placeholder="Last Name"
                    className="w-full px-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Email */}
                <div className="relative group">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"
                  />
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="Email Address"
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Phone Number */}
                <div className="relative group">
                  <Phone
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"
                  />
                  <input
                    name="phoneNumber"
                    type="tel"
                    required
                    placeholder="Phone Number (e.g. 0912345678)"
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Password */}
                <div className="relative group">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"
                  />

                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Create Password"
                    className="w-full pl-12 pr-12 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[60px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create My Account
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-8 flex items-center gap-4">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-xs text-slate-400 uppercase tracking-wider">
                  Already have an account?
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <Link
                href="/login"
                className="block w-full text-center border border-slate-300 hover:border-slate-900 text-slate-700 hover:text-slate-900 py-3 rounded-xl font-medium transition-all"
              >
                Sign In
              </Link>
            </div>

            {/* Footer */}
            <p className="text-center mt-8 text-xs text-slate-400 font-medium">
              Secure payments · Encrypted data · Trusted checkout
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
