
"use client";

import { signIn, getSession } from "next-auth/react";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { ArrowRight, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";

function getSafeCallbackUrl(raw: string | null): string {
  if (!raw) return "/";

  // Already a relative path (and not a protocol-relative URL like "//evil.com")
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }

  // Absolute URL — extract just the path (+ search/hash) so we never
  // redirect off-site, and so router.push() gets a client-side route.
  try {
    const url = new URL(raw);
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshCart } = useCart();

  // Get the callback URL (if any) and only allow internal URLs
  const rawCallbackUrl = searchParams.get("callbackUrl");
  const callbackUrl = getSafeCallbackUrl(rawCallbackUrl);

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
      callbackUrl,
      redirect: false,
    });

    if (res?.error) {
      setError("The email or password you entered is incorrect.");
      setLoading(false);
      return;
    }

    // Refresh the cart after login
    await refreshCart();

    // Get the latest session
    const session = await getSession();

    // Admins always go to the admin dashboard
    if (session?.user?.role === "ADMIN") {
      router.push("/admin");
      return;
    }

    // Customers return to the page they came from
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-slate-100 relative overflow-hidden">
      {/* Background Gradient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-indigo-100 rounded-full blur-[160px] opacity-50" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-100 rounded-full blur-[160px] opacity-50" />

      <div className="relative z-10 grid lg:grid-cols-2 min-h-screen">
        {/* LEFT SIDE — BRAND EXPERIENCE (desktop only) */}
        <div className="hidden lg:flex flex-col justify-center p-12 xl:p-16">
          <div className="max-w-xl mx-auto space-y-12">
            {/* Logo */}
            <h1 className="text-4xl xl:text-5xl font-black tracking-tight text-slate-900">
              Merkato Gebeya<span className="text-indigo-600">.</span>
            </h1>

            {/* Hero Messaging */}
            <div className="space-y-6">
              <h2 className="text-5xl xl:text-6xl font-bold leading-tight text-slate-900">
                Commerce
                <br />
                Refined for the
                <br />
                Modern Era
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Seamless marketplace infrastructure with powerful admin
                controls, intelligent cart systems, and a frictionless customer
                journey.
              </p>
            </div>

            {/* Trust Note */}
            <p className="text-sm uppercase tracking-widest text-slate-400 font-semibold">
              Secure Authentication · Enterprise Ready
            </p>
          </div>
        </div>

        {/* RIGHT SIDE — LOGIN FORM */}
        <div className="flex items-center justify-center px-6 py-12 lg:py-0 lg:px-12 xl:px-16">
          <div className="w-full max-w-lg">
            {/* Mobile-only Brand */}
            <div className="lg:hidden text-center mb-10">
              <h1 className="text-4xl font-black text-slate-900">
                Merkato<span className="text-indigo-600">.</span>
              </h1>
            </div>

            {/* Login Card */}
            <div className="bg-white/70 backdrop-blur-2xl border border-white/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] rounded-[2.5rem] p-8 md:p-10 lg:p-12">
              {/* Header */}
              <div className="mb-10 text-center lg:text-left">
                <h2 className="text-3xl font-bold text-slate-900">
                  Welcome Back
                </h2>
                <p className="mt-3 text-slate-500">
                  Sign in to continue your shopping experience
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-7">
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-medium animate-in slide-in-from-top-1">
                    {error}
                  </div>
                )}

                {/* Email Field */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-600 uppercase tracking-wider">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name@example.com"
                      className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="block text-sm font-semibold text-slate-600 uppercase tracking-wider">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-sm text-indigo-600 font-medium hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="w-full pl-12 pr-12 py-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-900 placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-10 flex items-center gap-4">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-sm text-slate-500 font-medium">
                  New to Merkato?
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Register CTA */}
              <Link
                href="/register"
                className="block w-full text-center py-4 border border-slate-300 hover:border-slate-900 text-slate-700 hover:text-slate-900 rounded-xl font-medium transition-all"
              >
                Create New Account
              </Link>
            </div>

            {/* Trust Badge */}
            <p className="text-center mt-8 text-sm text-slate-400 font-medium">
              Protected by 256-bit SSL • Secure &amp; Encrypted
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="text-slate-500 font-medium">
            Loading login page...
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
