import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { redirect } from "next/navigation";
import {
  UserPlus,
  Mail,
  ShieldCheck,
  Calendar,
  MoreVertical,
  User as UserIcon,
} from "lucide-react";
import UserFilters from "../../components/admin/UserFilters";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    role?: string;
  }>;
}

export default async function AdminUsers({ searchParams }: PageProps) {
  const auth = await requireAuth("ADMIN");
  if (auth instanceof Response) redirect("/login");

  const params = await searchParams;
  const q = params.q || "";
  const role = params.role || "";

  const users = await prisma.user.findMany({
    where: {
      AND: [
        q ? { email: { contains: q, mode: "insensitive" as const } } : {},
        role ? { role: role as "ADMIN" | "USER" } : {},
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-screen bg-slate-50/30">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Users
          </h1>
          <p className="text-slate-500 font-medium">
            Manage permissions and account access.
          </p>
        </div>
        <Link
          href="/admin/users/new"
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-emerald-100 w-full md:w-auto justify-center"
        >
          <UserPlus size={20} />
          Add New User
        </Link>
      </div>

      {/* Search & Filter Component */}
      <UserFilters />

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200">
                <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                  User Details
                </th>
                <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                  Role
                </th>
                <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider">
                  Joined Date
                </th>
                <th className="p-4 font-bold text-slate-600 text-xs uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-blue-50/30 transition-colors group"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Avatar with Initials */}
                      <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200 uppercase">
                        {u.email.substring(0, 2)}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          {u.email}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ID: {u.id.slice(-12)}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        u.role === "ADMIN"
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}
                    >
                      <ShieldCheck size={12} strokeWidth={3} />
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                      <Calendar size={14} />
                      {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 hover:bg-white px-3 py-2 rounded-xl transition-all font-bold text-sm border border-transparent hover:border-slate-200"
                    >
                      <MoreVertical size={18} />
                      <span>Edit</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {users.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center mt-6 shadow-sm">
          <UserIcon className="mx-auto text-slate-200 mb-4" size={48} />
          <h2 className="text-xl font-bold text-slate-800">No users found</h2>
          <p className="text-slate-500 mt-2">
            Adjust your search or add a new member to the team.
          </p>
        </div>
      )}
    </div>
  );
}
