"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { useToast } from "@/components/ui/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const form = e.currentTarget;
      const payload = {
        firstName: (form.firstName as HTMLInputElement).value.trim(),
        lastName: (form.lastName as HTMLInputElement).value.trim(),
        email: (form.email as HTMLInputElement).value.trim(),
        phoneNumber: (form.phoneNumber as HTMLInputElement).value.trim(),
        password: (form.password as HTMLInputElement).value,
      };

      const res = await fetch("/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.message || "Registration failed";
        setError(msg);
        showError(msg);
        setLoading(false);
        return;
      }

      success("Account created! Please sign in.");
      router.push("/login");
    } catch {
      setError("Network error during registration");
      showError("Network error during registration");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 grid lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 text-white p-14 relative overflow-hidden">
        <div className="relative z-10">
          <Link href="/" className="text-3xl font-black tracking-tight">
            Merkato<span className="text-teal-400">.</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-bold uppercase tracking-wider">
            <ShoppingBag size={13} /> Customer Account
          </span>
          <h1 className="text-4xl font-extrabold leading-tight">
            Discover Products. One Cart. Seamless Checkout.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Create your customer account to save delivery addresses, combine
            items from multiple merchants, and track every order.
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Fast Checkout · Order Tracking · Chapa Security
        </p>

        <div className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />
      </div>

      {/* Right Register Form */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Create Customer Account
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Get started in under a minute
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="firstName"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  First Name
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    placeholder="Abebe"
                    className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="lastName"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Last Name
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  placeholder="Kebede"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="phoneNumber"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Phone Number
              </label>
              <div className="relative">
                <Phone
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  required
                  placeholder="0912345678"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2 text-center text-xs text-slate-500">
            <p>
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-teal-700 hover:underline"
              >
                Sign In
              </Link>
            </p>
            <p>
              Want to sell on Merkato?{" "}
              <Link
                href="/merchant/register"
                className="font-bold text-slate-900 hover:underline"
              >
                Register as a Merchant
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
