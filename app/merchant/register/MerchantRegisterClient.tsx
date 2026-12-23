"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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
  Clock,
  ShieldAlert,
  Info,
  RotateCcw,
} from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

type BusinessPrefill = {
  businessName: string;
  storeName: string;
  storeDescription: string;
  businessEmail: string;
  businessPhone: string;
  taxId: string;
  city: string;
  address: string;
};

export type OnboardingProps =
  | { mode: "guest" }
  | {
      mode: "customer";
      user: {
        email: string;
        firstName: string | null;
        lastName: string | null;
      };
    }
  | {
      mode: "merchant";
      status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
      businessName: string;
      storeName: string;
      rejectionReason: string | null;
      prefill: BusinessPrefill;
    }
  | { mode: "admin" };

export default function MerchantRegisterClient({
  state,
}: {
  state: OnboardingProps;
}) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { success, error: showError } = useToast();

  const isGuest = state.mode === "guest";
  const isReapply = state.mode === "merchant" && state.status === "REJECTED";

  const [reapplying, setReapplying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submittedStoreName, setSubmittedStoreName] = useState<string | null>(
    null
  );

  const [accountForm, setAccountForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    password: "",
  });

  const [businessForm, setBusinessForm] = useState<BusinessPrefill>(
    state.mode === "merchant"
      ? state.prefill
      : {
          businessName: "",
          storeName: "",
          storeDescription: "",
          businessEmail: state.mode === "customer" ? state.user.email : "",
          businessPhone: "",
          taxId: "",
          city: "",
          address: "",
        }
  );

  if (state.mode === "admin") {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-xs space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">
            Administrator Account
          </h1>
          <p className="text-sm text-slate-500">
            Administrator accounts supervise the marketplace and cannot register
            as merchants.
          </p>
          <Link
            href="/admin/merchants"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
          >
            Go to Merchant Management <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  // Existing merchant status view (unless REJECTED and user clicked Reapply)
  if (state.mode === "merchant" && !reapplying && !submittedStoreName) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              {state.status === "APPROVED" ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              ) : state.status === "PENDING" ? (
                <Clock className="w-6 h-6 text-amber-600" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-rose-600" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900">
                  {state.storeName}
                </h1>
                <Badge variant={statusBadgeVariant(state.status)}>
                  {state.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Business: {state.businessName}
              </p>
            </div>
          </div>

          {state.status === "PENDING" && (
            <p className="text-sm text-slate-600 leading-relaxed">
              Your merchant application is currently under administrator review.
              You cannot submit a duplicate application while this request is
              pending.
            </p>
          )}

          {state.status === "APPROVED" && (
            <p className="text-sm text-slate-600 leading-relaxed">
              Your merchant account is approved and active! Manage your
              products, inventory, and customer orders from the Merchant Portal.
            </p>
          )}

          {(state.status === "REJECTED" || state.status === "SUSPENDED") && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-1">
              <p className="font-bold">
                {state.status === "REJECTED"
                  ? "Application Rejected"
                  : "Store Suspended"}
              </p>
              <p>
                {state.rejectionReason ||
                  "Please contact marketplace support for details."}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            {(state.status === "APPROVED" || state.status === "PENDING") && (
              <Link
                href="/merchant"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
              >
                Open Merchant Portal <ArrowRight size={15} />
              </Link>
            )}

            {isReapply && (
              <button
                type="button"
                onClick={() => setReapplying(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
              >
                <RotateCcw size={15} />
                Update & Reapply
              </button>
            )}

            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submittedStoreName) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center shadow-xs space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Merchant Application Submitted
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your store{" "}
            <span className="font-bold text-slate-900">
              {submittedStoreName}
            </span>{" "}
            has been created with <span className="font-semibold">PENDING</span>{" "}
            status. An administrator will review your application before your
            products can go live.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            {isGuest ? (
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
              >
                Sign In to Track Status
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  router.push("/merchant");
                  router.refresh();
                }}
                className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
              >
                View Application Status
              </button>
            )}
            <Link
              href="/"
              className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (businessForm.storeDescription.trim().length < 10) {
      setError("Store description must be at least 10 characters.");
      return;
    }

    setLoading(true);
    try {
      const payload = isGuest
        ? { ...accountForm, ...businessForm }
        : businessForm;

      const res = await fetch("/api/merchants/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error || "Merchant application failed";
        setError(msg);
        showError(msg);
        return;
      }

      if (!isGuest) {
        await updateSession();
      }

      success("Merchant application submitted!");
      setSubmittedStoreName(data?.store?.name || businessForm.storeName);
    } catch {
      setError("Network error while submitting application");
      showError("Network error while submitting application");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2.5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
            <Store className="w-3.5 h-3.5" /> Merchant Onboarding
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Start Selling on Merkato
          </h1>
          <p className="text-sm sm:text-base text-slate-500 max-w-2xl mx-auto">
            Apply to open your own storefront on Merkato, manage your inventory
            in ETB, and receive Chapa-verified customer orders.
          </p>
        </div>

        {/* Approval Notice */}
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-teal-50/70 border border-teal-200 text-teal-950 text-xs sm:text-sm">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-700" />
          <span>
            All merchant applications require administrator approval before your
            store and products become visible to shoppers.
          </span>
        </div>

        {/* Authenticated Customer Identity Confirmation */}
        {state.mode === "customer" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                {(state.user.firstName?.[0] || state.user.email[0]).toUpperCase()}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Applying With Existing Account
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {[state.user.firstName, state.user.lastName]
                    .filter(Boolean)
                    .join(" ") || state.user.email}{" "}
                  <span className="font-normal text-slate-500">
                    ({state.user.email})
                  </span>
                </p>
              </div>
            </div>
            <Badge variant="accent">Account Verified</Badge>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-3xl shadow-xs p-6 sm:p-10 space-y-8"
        >
          {error && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {/* Section 1: Guest Account Owner Details ONLY when not logged in */}
          {isGuest && (
            <section className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <User className="w-4 h-4 text-teal-700" />
                Section 1: Account Owner Details
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="firstName"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    First Name *
                  </label>
                  <input
                    id="firstName"
                    required
                    value={accountForm.firstName}
                    onChange={(e) =>
                      setAccountForm((p) => ({ ...p, firstName: e.target.value }))
                    }
                    placeholder="Abebe"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lastName"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Last Name *
                  </label>
                  <input
                    id="lastName"
                    required
                    value={accountForm.lastName}
                    onChange={(e) =>
                      setAccountForm((p) => ({ ...p, lastName: e.target.value }))
                    }
                    placeholder="Kebede"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Login Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={accountForm.email}
                      onChange={(e) =>
                        setAccountForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="merchant@example.com"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="phoneNumber"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Personal Phone *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="phoneNumber"
                      type="tel"
                      required
                      value={accountForm.phoneNumber}
                      onChange={(e) =>
                        setAccountForm((p) => ({
                          ...p,
                          phoneNumber: e.target.value,
                        }))
                      }
                      placeholder="0911223344"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Password (minimum 8 characters) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={accountForm.password}
                    onChange={(e) =>
                      setAccountForm((p) => ({ ...p, password: e.target.value }))
                    }
                    placeholder="••••••••"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Section 2: Business & Store Information */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-700" />
              {isGuest
                ? "Section 2: Business & Store Information"
                : "Business & Store Information"}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="businessName"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Legal Business Name *
                </label>
                <input
                  id="businessName"
                  required
                  value={businessForm.businessName}
                  onChange={(e) =>
                    setBusinessForm((p) => ({
                      ...p,
                      businessName: e.target.value,
                    }))
                  }
                  placeholder="Addis Craft Trading PLC"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="storeName"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Public Store Name *
                </label>
                <input
                  id="storeName"
                  required
                  value={businessForm.storeName}
                  onChange={(e) =>
                    setBusinessForm((p) => ({
                      ...p,
                      storeName: e.target.value,
                    }))
                  }
                  placeholder="Addis Craft Store"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="storeDescription"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Store Description (min 10 characters) *
              </label>
              <textarea
                id="storeDescription"
                required
                minLength={10}
                rows={3}
                value={businessForm.storeDescription}
                onChange={(e) =>
                  setBusinessForm((p) => ({
                    ...p,
                    storeDescription: e.target.value,
                  }))
                }
                placeholder="Tell customers about your products, quality standards, and delivery areas..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm resize-none"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="businessEmail"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Store Contact Email *
                </label>
                <input
                  id="businessEmail"
                  type="email"
                  required
                  value={businessForm.businessEmail}
                  onChange={(e) =>
                    setBusinessForm((p) => ({
                      ...p,
                      businessEmail: e.target.value,
                    }))
                  }
                  placeholder="store@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="businessPhone"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Store Phone *
                </label>
                <input
                  id="businessPhone"
                  type="tel"
                  required
                  minLength={9}
                  value={businessForm.businessPhone}
                  onChange={(e) =>
                    setBusinessForm((p) => ({
                      ...p,
                      businessPhone: e.target.value,
                    }))
                  }
                  placeholder="0911000000"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="taxId"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  TIN / Tax ID (Optional)
                </label>
                <input
                  id="taxId"
                  value={businessForm.taxId}
                  onChange={(e) =>
                    setBusinessForm((p) => ({ ...p, taxId: e.target.value }))
                  }
                  placeholder="0012345678"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="city"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  City *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="city"
                    required
                    value={businessForm.city}
                    onChange={(e) =>
                      setBusinessForm((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="Addis Ababa"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="address"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Street / Area Address *
                </label>
                <input
                  id="address"
                  required
                  value={businessForm.address}
                  onChange={(e) =>
                    setBusinessForm((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Bole Sub-city, Woreda 03"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                />
              </div>
            </div>
          </section>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            {isGuest ? (
              <p className="text-xs text-slate-500">
                Already registered?{" "}
                <Link
                  href="/login?callbackUrl=/merchant/register"
                  className="font-bold text-teal-700 hover:underline"
                >
                  Sign in to your customer account.
                </Link>
              </p>
            ) : (
              <span className="text-xs text-slate-400">
                Your existing account identity will be preserved.
              </span>
            )}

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
                  {isReapply ? "Resubmit Application" : "Submit Merchant Application"}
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
