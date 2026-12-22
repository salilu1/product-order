"use client";

import { useEffect, useState } from "react";
import { Store, Save, Loader2, MapPin, Mail, Phone, Info } from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, Skeleton } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";

type StoreResponse = {
  merchantProfile: {
    id: string;
    businessName: string;
    status: string;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    address: string | null;
    city: string | null;
    status: "PENDING" | "ACTIVE" | "INACTIVE" | "SUSPENDED";
    createdAt: string;
    _count: { products: number; merchantOrders: number };
  } | null;
};

export default function MerchantStorePage() {
  const { success, error: showError } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<StoreResponse | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");

  useEffect(() => {
    fetch("/api/merchant/store")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load store");
        return res.json() as Promise<StoreResponse>;
      })
      .then((payload) => {
        setData(payload);
        if (payload.store) {
          setName(payload.store.name);
          setDescription(payload.store.description || "");
          setContactEmail(payload.store.contactEmail || "");
          setContactPhone(payload.store.contactPhone || "");
          setCity(payload.store.city || "");
          setAddress(payload.store.address || "");
          setStatus(payload.store.status === "INACTIVE" ? "INACTIVE" : "ACTIVE");
        }
      })
      .catch(() => showError("Unable to load store details"))
      .finally(() => setLoading(false));
  }, [showError]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const canChangeStatus = data?.merchantProfile.status === "APPROVED";
      const res = await fetch("/api/merchant/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          contactEmail,
          contactPhone,
          city,
          address,
          ...(canChangeStatus ? { status } : {}),
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Update failed");
      }

      setData((prev) => (prev ? { ...prev, store: { ...prev.store!, ...body } } : prev));
      success("Store profile updated");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!data?.store) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <p className="font-bold text-slate-800">No store profile found.</p>
      </div>
    );
  }

  const isApproved = data.merchantProfile.status === "APPROVED";

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        eyebrow="Store Settings"
        title={data.store.name}
        description={`Slug: /stores/${data.store.slug} · ${data.store._count.products} products · ${data.store._count.merchantOrders} orders`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={statusBadgeVariant(data.merchantProfile.status)}>
              Merchant: {data.merchantProfile.status}
            </Badge>
            <Badge variant={statusBadgeVariant(data.store.status)}>
              Store: {data.store.status}
            </Badge>
          </div>
        }
      />

      {!isApproved && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Your merchant account is currently <strong>{data.merchantProfile.status}</strong>.
            You can update your store details now; store activation unlocks once an
            administrator approves your account.
          </span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="storeName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Store Name *
            </label>
            <div className="relative">
              <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="storeName"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="businessName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Legal Business Name
            </label>
            <input
              id="businessName"
              disabled
              value={data.merchantProfile.businessName}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label htmlFor="storeDescription" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Store Description
          </label>
          <textarea
            id="storeDescription"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your store, specialties, and delivery turnaround..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm resize-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="contactEmail" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Contact Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="contactEmail"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contactPhone" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Contact Phone
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="contactPhone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="city" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              City
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="address" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Street Address
            </label>
            <input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
            />
          </div>
        </div>

        {isApproved && (
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Store Visibility
            </span>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
              {(["ACTIVE", "INACTIVE"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                    status === opt
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving..." : "Save Store Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
