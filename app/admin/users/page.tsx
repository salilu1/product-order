import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import type { Prisma } from "@prisma/client";
import {
  UserPlus,
  Calendar,
  Edit3,
  User as UserIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, EmptyState } from "@/components/ui/Feedback";
import UserFilters from "../../components/admin/UserFilters";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    role?: string;
    page?: string;
  }>;
}

export default async function AdminUsers({ searchParams }: PageProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) redirect("/login");

  const params = await searchParams;
  const q = params.q?.trim() || "";
  const role = params.role || "";
  const currentPage = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const pageSize = 15;

  const where: Prisma.userWhereInput = {
    ...(q && {
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(role && ["ADMIN", "MERCHANT", "CUSTOMER"].includes(role)
      ? { role: role as "ADMIN" | "MERCHANT" | "CUSTOMER" }
      : {}),
  };

  const [users, totalCount] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    sp.set("page", String(p));
    if (q) sp.set("q", q);
    if (role) sp.set("role", role);
    return `/admin/users?${sp.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access Control"
        title="Users"
        description={`${totalCount} account(s) across Customers, Merchants, and Admins`}
        actions={
          <Link
            href="/admin/users/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
          >
            <UserPlus size={16} />
            Add User
          </Link>
        }
      />

      <UserFilters />

      {users.length === 0 ? (
        <EmptyState
          icon={<UserIcon className="w-6 h-6" />}
          title="No users found"
          description="Try adjusting your search or role filter."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Account Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div>
                        <p className="font-bold text-slate-900">{u.email}</p>
                        {(u.firstName || u.lastName) && (
                          <p className="text-xs text-slate-500">
                            {[u.firstName, u.lastName].filter(Boolean).join(" ")}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={u.role === "ADMIN" ? "accent" : "info"}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadgeVariant(u.isActive ? "ACTIVE" : "SUSPENDED")}>
                        {u.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={13} />
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-teal-700 hover:bg-teal-50 transition"
                      >
                        <Edit3 size={14} /> Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Link
                  href={pageHref(Math.max(1, currentPage - 1))}
                  className={`p-1.5 rounded-lg border border-slate-200 ${
                    currentPage <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ChevronLeft size={16} />
                </Link>
                <Link
                  href={pageHref(Math.min(totalPages, currentPage + 1))}
                  className={`p-1.5 rounded-lg border border-slate-200 ${
                    currentPage >= totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ChevronRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
