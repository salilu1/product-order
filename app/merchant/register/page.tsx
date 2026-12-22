"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Store,
  User,
  Mail,
  Phone,
  Lock,
  Building2,
  MapPin,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export default function MerchantRegisterPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    password: "",
    businessName: "",
    storeName: "",
    storeDescription: "",
    businessEmail: "",
    businessPhone: "",
    taxId: "",
    city: "",
    address: "",
  });

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/merchants/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data?.error || "Merchant registration failed";
        setError(msg);
        showError(msg);
        setLoading(false);
        return;
      }

      success("Application submitted! Sign in to track your approval status.");
      setSubmitted(true);
    } catch {
      setError("Network error while submitting application");
      showError("Network error while submitting application");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center shadow-sm space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Merchant Application Submitted
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your store <span className="font-bold text-slate-900">{form.storeName}</span>{" "}
            has been created with <span className="font-semibold">PENDING</span> status.
            An administrator will review your application shortly. You can sign in now
            to view your application status.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
            >
              Sign In to Merchant Portal
            </button>
            <Link
              href="/"
              className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Store className="w-3.5 h-3.5" /> Sell on Merkato
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Open Your Merchant Store
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-2 max-w-xl mx-auto">
            Register your business, manage your own inventory, and reach customers
            across Ethiopia with Chapa-powered checkout.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 sm:p-10 space-y-8"
        >
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Account Credentials */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <User className="w-4 h-4 text-teal-700" />
              Account Owner Details
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  First Name *
                </label>
                <input
                  id="firstName"
                  required
                  value={form.firstName}
                  onChange={(e) => updateField("firstName", e.target.value)}
                  placeholder="Abebe"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Last Name *
                </label>
                <input
                  id="lastName"
                  required
                  value={form.lastName}
                  onChange={(e) => updateField("lastName", e.target.value)}
                  placeholder="Kebede"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Login Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="merchant@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phoneNumber" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Personal Phone *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="phoneNumber"
                    type="tel"
                    required
                    value={form.phoneNumber}
                    onChange={(e) => updateField("phoneNumber", e.target.value)}
                    placeholder="0911223344"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Password (min 8 characters) *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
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
          </section>

          {/* Business & Store Info */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-700" />
              Business & Store Information
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="businessName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Legal Business Name *
                </label>
                <input
                  id="businessName"
                  required
                  value={form.businessName}
                  onChange={(e) => updateField("businessName", e.target.value)}
                  placeholder="Addis Craft Trading PLC"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="storeName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Public Store Name *
                </label>
                <input
                  id="storeName"
                  required
                  value={form.storeName}
                  onChange={(e) => updateField("storeName", e.target.value)}
                  placeholder="Addis Craft Store"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="storeDescription" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Store Description
              </label>
              <textarea
                id="storeDescription"
                rows={3}
                value={form.storeDescription}
                onChange={(e) => updateField("storeDescription", e.target.value)}
                placeholder="Tell customers what you sell..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm resize-none"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="businessEmail" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Store Contact Email
                </label>
                <input
                  id="businessEmail"
                  type="email"
                  value={form.businessEmail}
                  onChange={(e) => updateField("businessEmail", e.target.value)}
                  placeholder="store@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="businessPhone" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Store Phone
                </label>
                <input
                  id="businessPhone"
                  type="tel"
                  value={form.businessPhone}
                  onChange={(e) => updateField("businessPhone", e.target.value)}
                  placeholder="0911000000"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="taxId" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  TIN / Tax ID (Optional)
                </label>
                <input
                  id="taxId"
                  value={form.taxId}
                  onChange={(e) => updateField("taxId", e.target.value)}
                  placeholder="0012345678"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="city" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  City
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="city"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Addis Ababa"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="address" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Street / Area Address
                </label>
                <input
                  id="address"
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  placeholder="Bole Sub-city, Woreda 03"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>
          </section>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Already registered?{" "}
              <Link href="/login" className="font-bold text-teal-700 hover:underline">
                Sign in to Merchant Portal
              </Link>
            </p>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting Application...
                </>
              ) : (
                <>
                  Submit Merchant Application
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
