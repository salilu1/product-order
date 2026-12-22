import React from "react";

type BadgeVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  accent: "bg-teal-50 text-teal-800 border-teal-200",
};

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status.toUpperCase()) {
    case "APPROVED":
    case "ACTIVE":
    case "DELIVERED":
    case "COMPLETED":
    case "SUCCESS":
      return "success";
    case "PENDING":
    case "DRAFT":
    case "PARTIALLY_SHIPPED":
    case "PARTIALLY_DELIVERED":
      return "warning";
    case "CONFIRMED":
    case "PROCESSING":
    case "SHIPPED":
      return "info";
    case "REJECTED":
    case "SUSPENDED":
    case "CANCELLED":
    case "FAILED":
      return "danger";
    default:
      return "neutral";
  }
}
