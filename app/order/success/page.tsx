import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError } from "@/lib/auth/rbac";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { CheckCircle2, Store, XCircle, ArrowRight } from "lucide-react";

interface Props {
  searchParams: Promise<{ tx_ref?: string }>;
}

export default async function OrderSuccessPage({ searchParams }: Props) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) redirect("/login");

  const resolvedParams = await searchParams;
  const txRef = resolvedParams.tx_ref;

  if (!txRef) {
    notFound();
  }

  const payment = await prisma.payment.findUnique({
    where: { txRef },
    include: {
      order: {
        include: {
          merchantOrders: {
            include: {
              store: { select: { id: true, name: true, slug: true } },
              items: true,
            },
          },
          items: { include: { product: true } },
        },
      },
    },
  });

  if (!payment) {
    notFound();
  }

  if (auth.user.role !== "ADMIN" && payment.userId !== auth.user.id) {
    notFound();
  }

  if (payment.status === "PENDING") {
    redirect(`/payment/chapa/return?tx_ref=${encodeURIComponent(txRef)}`);
  }

  if (payment.status === "FAILED") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
        <h1 className="text-3xl font-extrabold text-slate-900">
          Payment Failed
        </h1>
        <p className="text-sm text-slate-500">
          {payment.failureReason ||
            "There was an issue processing your transaction. You can retry from your order page."}
        </p>
        <Link
          href={`/orders/${payment.orderId}`}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold"
        >
          View Order & Retry <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const order = payment.order;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-3 shadow-xs">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h1 className="text-3xl font-extrabold text-slate-900">
          Payment Confirmed
        </h1>
        <p className="text-sm text-slate-500">
          Thank you for shopping on Merkato. Each merchant store has received its
          fulfillment order.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid sm:grid-cols-3 gap-4 text-sm">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Order Number
          </p>
          <p className="font-mono font-bold text-slate-900">
            {order.orderNumber}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Transaction Ref
          </p>
          <p className="font-mono text-xs text-slate-700 break-all">
            {payment.txRef}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Paid
          </p>
          <p className="font-extrabold text-emerald-700">
            {formatCurrency(Number(payment.amount), payment.currency)}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Merchant Fulfillment Breakdown
        </h2>

        {order.merchantOrders.map((mo) => (
          <div
            key={mo.id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                <Store size={15} className="text-teal-700" />
                {mo.store.name}
              </span>
              <Badge variant={statusBadgeVariant(mo.status)}>{mo.status}</Badge>
            </div>
            <ul className="divide-y divide-slate-100 px-5">
              {mo.items.map((item) => (
                <li
                  key={item.id}
                  className="py-3 flex justify-between items-center text-sm"
                >
                  <span className="text-slate-700">
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(Number(item.subtotal), order.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-3">
        <Link
          href={`/orders/${order.id}`}
          className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
        >
          Track Order Progress
        </Link>
        <Link
          href="/"
          className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
