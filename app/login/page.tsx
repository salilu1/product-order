"use client";

import { signIn, getSession } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { ArrowRight, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { refreshCart } = useCart();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setError("The email or password you entered is incorrect.");
      setLoading(false);
      return;
    }

    await refreshCart();
    const session = await getSession();

    // Smart Redirect Logic
    if (session?.user?.role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/");
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-slate-100 relative overflow-hidden">
      {/* Background Gradient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-indigo-100 rounded-full blur-[160px] opacity-50" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-100 rounded-full blur-[160px] opacity-50" />

      <div className="relative z-10 grid lg:grid-cols-2 min-h-screen">
        {/* LEFT SIDE — BRAND EXPERIENCE */}
        <div className="hidden lg:flex flex-col justify-between p-16">
          {/* Logo / Brand */}
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Merkato<span className="text-indigo-600">.</span>
            </h1>
          </div>

          {/* Hero Messaging */}
          <div className="max-w-md">
            <h2 className="text-5xl font-bold leading-tight text-slate-900">
              Commerce
              <br />
              Refined for the
              <br />
              Modern Era
            </h2>
            <p className="mt-6 text-slate-500 text-lg leading-relaxed">
              Seamless marketplace infrastructure with powerful admin controls,
              intelligent cart systems, and a frictionless customer journey.
            </p>
          </div>

          {/* Footer Note */}
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400 font-semibold">
            Secure Authentication · Enterprise Ready
          </p>
        </div>

        {/* RIGHT SIDE — LOGIN PANEL */}
        <div className="flex items-center justify-center px-6 py-12 lg:px-16">
          <div className="w-full max-w-md">
            {/* Mobile Brand */}
            <div className="lg:hidden text-center mb-10">
              <h1 className="text-3xl font-black text-slate-900">
                Merkato<span className="text-indigo-600">.</span>
              </h1>
            </div>

            {/* Glass Login Card */}
            <div className="bg-white/70 backdrop-blur-2xl border border-white/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] rounded-[2.5rem] p-8 md:p-10">
              {/* Header */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900">
                  Welcome Back
                </h2>
                <p className="text-slate-500 mt-2 text-sm">
                  Enter your credentials to continue
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-medium animate-in slide-in-from-top-1">
                    {error}
                  </div>
                )}

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Email
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                      <Mail size={18} />
                    </div>
                    <input
                      name="email"
                      type="email"
                      required
                      placeholder="name@example.com"
                      className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Password
                    </label>
                    <Link
                      href="#"
                      className="text-xs text-indigo-600 font-medium hover:underline"
                    >
                      Forgot?
                    </Link>
                  </div>

                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                      <Lock size={18} />
                    </div>

                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      className="w-full pl-12 pr-12 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-900 placeholder:text-slate-400"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[60px] bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-8 flex items-center gap-4">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-xs text-slate-400 uppercase tracking-wider">
                  New User
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Register */}
              <Link
                href="/register"
                className="block w-full text-center border border-slate-300 hover:border-slate-900 text-slate-700 hover:text-slate-900 py-3 rounded-xl font-medium transition-all"
              >
                Create an Account
              </Link>
            </div>

            {/* Bottom Trust Note */}
            <p className="text-center mt-8 text-xs text-slate-400 font-medium">
              256-bit SSL Encryption · Enterprise-grade security
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
