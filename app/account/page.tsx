"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, MapPin, Plus, Trash2, Save, Loader2, ShoppingBag, CheckCircle2 } from "lucide-react";
import { PageHeader, Skeleton, EmptyState } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type ProfileData = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  role: string;
};

type AddressItem = {
  id: string;
  label: string | null;
  fullName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  region: string | null;
  isDefault: boolean;
};

export default function CustomerAccountPage() {
  const { success, error: showError } = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "",
    fullName: "",
    phoneNumber: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    isDefault: false,
  });

  const [deleteTarget, setDeleteTarget] = useState<AddressItem | null>(null);
  const [deletingAddr, setDeletingAddr] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/account").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([prof, addrs]) => {
        if (prof) {
          setProfile(prof);
          setFirstName(prof.firstName || "");
          setLastName(prof.lastName || "");
          setPhoneNumber(prof.phoneNumber || "");
        }
        setAddresses(Array.isArray(addrs) ? addrs : []);
      })
      .catch(() => showError("Failed to load account details"))
      .finally(() => setLoading(false));
  }, [showError]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phoneNumber }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Update failed");
      setProfile(data);
      success("Profile updated");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addrForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to add address");

      setAddresses((prev) =>
        data.isDefault
          ? [data, ...prev.map((a) => ({ ...a, isDefault: false }))]
          : [data, ...prev]
      );
      setAddrForm({
        label: "",
        fullName: "",
        phoneNumber: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        region: "",
        isDefault: false,
      });
      setShowAddForm(false);
      success("Address added");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to save address");
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleSetDefault(addr: AddressItem) {
    try {
      const res = await fetch(`/api/account/addresses/${addr.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addr.label || undefined,
          fullName: addr.fullName,
          phoneNumber: addr.phoneNumber,
          addressLine1: addr.addressLine1,
          addressLine2: addr.addressLine2 || undefined,
          city: addr.city,
          region: addr.region || undefined,
          isDefault: true,
        }),
      });
      if (!res.ok) throw new Error("Update failed");
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === addr.id }))
      );
      success("Default delivery address updated");
    } catch {
      showError("Could not update default address");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeletingAddr(true);
    try {
      const res = await fetch(`/api/account/addresses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");

      const refreshed = await fetch("/api/account/addresses").then((r) =>
        r.ok ? r.json() : []
      );
      setAddresses(refreshed);
      setDeleteTarget(null);
      success("Address deleted");
    } catch {
      showError("Failed to delete address");
    } finally {
      setDeletingAddr(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <PageHeader
        eyebrow="Customer Account"
        title="Profile & Delivery Addresses"
        description={profile?.email}
        actions={
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <ShoppingBag size={16} /> My Orders
          </Link>
        }
      />

      {/* Profile Form */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <User size={18} className="text-teal-700" />
          Personal Information
        </h2>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                First Name *
              </label>
              <input
                id="firstName"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Last Name *
              </label>
              <input
                id="lastName"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
            <div>
              <label htmlFor="phoneNumber" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Phone Number
              </label>
              <input
                id="phoneNumber"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
            >
              {savingProfile ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Addresses */}
      {profile?.role === "CUSTOMER" && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin size={18} className="text-teal-700" />
              Saved Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold transition"
            >
              <Plus size={14} /> {showAddForm ? "Close" : "Add Address"}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  placeholder="Label (Home, Office)"
                  value={addrForm.label}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, label: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
                <input
                  required
                  placeholder="Recipient Full Name *"
                  value={addrForm.fullName}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone Number *"
                  value={addrForm.phoneNumber}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, phoneNumber: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Street Address *"
                  value={addrForm.addressLine1}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, addressLine1: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
                <input
                  required
                  placeholder="City *"
                  value={addrForm.city}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, city: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
                <input
                  placeholder="Region (Optional)"
                  value={addrForm.region}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, region: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))
                    }
                  />
                  Set as default address
                </label>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold disabled:opacity-50"
                >
                  {savingAddr && <Loader2 size={14} className="animate-spin" />}
                  Save Address
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <EmptyState
              icon={<MapPin className="w-5 h-5" />}
              title="No saved addresses"
              description="Add a delivery address for faster multi-vendor checkout."
            />
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`p-4 rounded-2xl border space-y-2 ${
                    addr.isDefault
                      ? "border-teal-300 bg-teal-50/30"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {addr.label || addr.fullName}
                    </span>
                    <div className="flex items-center gap-2">
                      {addr.isDefault ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-700 text-white">
                          <CheckCircle2 size={11} /> Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSetDefault(addr)}
                          className="text-xs font-bold text-teal-700 hover:underline"
                        >
                          Make Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(addr)}
                        aria-label="Delete address"
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 font-medium">
                    {addr.fullName} · {addr.phoneNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {addr.addressLine1}, {addr.city}
                    {addr.region ? `, ${addr.region}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deletingAddr}
        destructive
        title="Delete Delivery Address"
        description={`Remove "${deleteTarget?.label || deleteTarget?.addressLine1}" from your saved addresses?`}
        confirmLabel="Delete Address"
      />
    </div>
  );
}
