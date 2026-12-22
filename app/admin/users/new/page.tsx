"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserPlus,
  Mail,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

export default function NewUser() {
  const router = useRouter();

  // Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("CUSTOMER");

  // UI State
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });

      if (!res.ok) throw new Error("Failed to create user");

      router.push("/admin/users");
      router.refresh();
    } catch (err) {
      alert("Failed to create user. Make sure the email is unique.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 min-h-[80vh] flex flex-col justify-center">
      {/* Breadcrumb */}
      <Link
        href="/admin/users"
        className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-6 font-semibold"
      >
        <ArrowLeft size={20} /> Back to Users
      </Link>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header Section */}
        <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h1 className="text-3xl font-black flex items-center gap-3">
              <UserPlus size={32} className="text-emerald-400" />
              Add Staff Member
            </h1>
            <p className="text-slate-400 mt-2">
              Create a new account and assign permissions for your team.
            </p>
          </div>
          {/* Decorative background element */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full -mr-16 -mt-16 blur-3xl" />
        </div>

        <form onSubmit={handleCreate} className="p-8 md:p-10 space-y-6">
          {/* Email Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Mail size={16} className="text-slate-400" /> Email Address
            </label>
            <input
              required
              type="email"
              placeholder="name@merkato.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
            />
          </div>

          {/* Password Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Lock size={16} className="text-slate-400" /> Security Password
            </label>
            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-200 p-4 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="text-[10px] text-slate-400 px-1">
              Ensure password is at least 8 characters long.
            </p>
          </div>

          {/* Role Selection */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <ShieldCheck size={16} className="text-slate-400" /> Permission
              Level
            </label>
            <div className="grid grid-cols-3 gap-4">
              {["CUSTOMER", "MERCHANT", "ADMIN"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRole(opt)}
                  className={`relative flex flex-col items-start p-4 rounded-2xl border-2 transition-all text-left ${
                    role === opt
                      ? "border-blue-600 bg-blue-50/50 ring-4 ring-blue-50"
                      : "border-slate-100 bg-slate-50 hover:border-slate-200"
                  }`}
                >
                  <span
                    className={`text-xs font-black tracking-widest ${role === opt ? "text-blue-600" : "text-slate-500"}`}
                  >
                    {opt}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-1 leading-tight">
                    {opt === "ADMIN"
                      ? "Full marketplace administration access."
                      : opt === "MERCHANT"
                        ? "Seller account for managing a store and orders."
                        : "Standard customer shopping account."}
                  </span>
                  {role === opt && (
                    <div className="absolute top-3 right-3 w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-white rounded-full" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
            <button
              disabled={loading}
              type="submit"
              className="flex-1 flex items-center justify-center gap-3 bg-slate-900 hover:bg-black disabled:bg-slate-400 text-white px-8 py-4 rounded-2xl font-black text-sm tracking-wide transition-all shadow-xl active:scale-95"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus size={20} />
                  Create User Account
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
