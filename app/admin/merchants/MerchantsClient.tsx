"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Search,
  Store,
  CheckCircle2,
  XCircle,
  Ban,
  RotateCcw,
  Loader2,
  MapPin,
  Mail,
  Phone,
} from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, EmptyState } from "@/components/ui/Feedback";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type MerchantRow = {
  id: string;
  businessName: string;
  businessEmail: string | null;
  businessPhone: string | null;
  taxId: string | null;
  description: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    status: string;
    city: string | null;
    address: string | null;
    productCount: number;
    orderCount: number;
  } | null;
};

const STATUS_TABS = ["ALL", "PENDING", "APPROVED", "SUSPENDED", "REJECTED"] as const;

export default function MerchantsClient({
  initialMerchants,
}: {
  initialMerchants: MerchantRow[];
}) {
  const router = useRouter();
  const { success, error: showError } = useToast();

  const [merchants, setMerchants] = useState<MerchantRow[]>(initialMerchants);
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    merchantId: string;
    businessName: string;
    targetStatus: "REJECTED" | "SUSPENDED";
  } | null>(null);
  const [reasonText, setReasonText] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return merchants.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.businessName.toLowerCase().includes(q) ||
        m.user.email.toLowerCase().includes(q) ||
        (m.store?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [merchants, statusFilter, query]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: merchants.length,
      PENDING: 0,
      APPROVED: 0,
      SUSPENDED: 0,
      REJECTED: 0,
    };
    for (const m of merchants) {
      map[m.status] = (map[m.status] ?? 0) + 1;
    }
    return map;
  }, [merchants]);

  async function updateMerchantStatus(
    merchantId: string,
    status: "APPROVED" | "REJECTED" | "SUSPENDED" | "PENDING",
    rejectionReason?: string
  ) {
    setBusyId(merchantId);
    try {
      const res = await fetch(`/api/admin/merchants/${merchantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, rejectionReason }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update merchant status");
      }

      setMerchants((prev) =>
        prev.map((m) => {
          if (m.id !== merchantId) return m;
          const nextStoreStatus =
            status === "APPROVED"
              ? "ACTIVE"
              : status === "SUSPENDED"
                ? "SUSPENDED"
                : status === "REJECTED"
                  ? "INACTIVE"
                  : "PENDING";
          return {
            ...m,
            status,
            rejectionReason: rejectionReason ?? null,
            store: m.store ? { ...m.store, status: nextStoreStatus } : null,
          };
        })
      );

      success(`Merchant updated to ${status}`);
      setReasonModal(null);
      setReasonText("");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Marketplace Governance"
        title="Merchant Applications & Stores"
        description="Review seller applications, approve new stores, and manage merchant compliance."
      />

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === tab
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab} ({counts[tab] ?? 0})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search store, business, email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
          />
        </div>
      </div>

      {/* Merchant Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No merchants match this filter"
          description="Merchant applications and approved seller stores will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const isBusy = busyId === m.id;
            return (
              <div
                key={m.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <Store size={18} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-slate-900">
                          {m.store?.name || m.businessName}
                        </h2>
                        <Badge variant={statusBadgeVariant(m.status)}>
                          {m.status}
                        </Badge>
                        {m.store && (
                          <Badge variant={statusBadgeVariant(m.store.status)}>
                            Store: {m.store.status}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        Business: {m.businessName}
                        {m.taxId ? ` · TIN: ${m.taxId}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail size={13} className="text-slate-400" />
                      {m.user.email}
                    </span>
                    {(m.businessPhone || m.user.phoneNumber) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} className="text-slate-400" />
                        {m.businessPhone || m.user.phoneNumber}
                      </span>
                    )}
                    {m.store?.city && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={13} className="text-slate-400" />
                        {m.store.city}
                      </span>
                    )}
                    {m.store && (
                      <span className="font-semibold text-slate-700">
                        {m.store.productCount} products · {m.store.orderCount} orders
                      </span>
                    )}
                  </div>

                  {m.rejectionReason && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-3 py-1.5">
                      Note: {m.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {m.status !== "APPROVED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateMerchantStatus(m.id, "APPROVED")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {m.status === "SUSPENDED" ? "Reactivate" : "Approve"}
                    </button>
                  )}

                  {m.status === "PENDING" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setReasonText("");
                        setReasonModal({
                          merchantId: m.id,
                          businessName: m.store?.name || m.businessName,
                          targetStatus: "REJECTED",
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}

                  {m.status === "APPROVED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setReasonText("");
                        setReasonModal({
                          merchantId: m.id,
                          businessName: m.store?.name || m.businessName,
                          targetStatus: "SUSPENDED",
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition disabled:opacity-50"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Suspend
                    </button>
                  )}

                  {m.status === "REJECTED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateMerchantStatus(m.id, "PENDING")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reopen Review
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject / Suspend Reason Modal */}
      <Modal
        open={!!reasonModal}
        onClose={() => setReasonModal(null)}
        title={
          reasonModal?.targetStatus === "REJECTED"
            ? "Reject Merchant Application"
            : "Suspend Merchant Store"
        }
        description={
          reasonModal
            ? `Provide a reason for ${reasonModal.businessName}. This will be visible to the merchant.`
            : undefined
        }
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder="Enter reason..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReasonModal(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!reasonText.trim() || !!busyId}
              onClick={() => {
                if (!reasonModal) return;
                void updateMerchantStatus(
                  reasonModal.merchantId,
                  reasonModal.targetStatus,
                  reasonText.trim()
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50"
            >
              {busyId && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirm {reasonModal?.targetStatus === "REJECTED" ? "Rejection" : "Suspension"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
