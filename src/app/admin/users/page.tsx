import Link from "next/link";
import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getAllUsers } from "@/services/user.service";
import { AdminUserTable } from "@/components/admin/AdminUserTable";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminUsersPage({ searchParams }: PageProps) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const limit = 20;

  const { users, meta } = await getAllUsers(page, limit);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <p className="text-sm text-gray-500">
          {meta.total} total users — page {meta.page} of {meta.totalPages}
        </p>
      </div>

      <AdminUserTable users={users} currentUserId={session.user.id} />

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
          <Link
            href={`/admin/users?page=${page - 1}`}
            aria-disabled={page <= 1}
            className={
              page <= 1
                ? "pointer-events-none rounded-md px-4 py-2 text-sm font-medium text-gray-300 ring-1 ring-gray-200"
                : "rounded-md px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
            }
          >
            Önceki
          </Link>

          <span className="text-sm text-gray-600">
            {(page - 1) * limit + 1}–{Math.min(page * limit, meta.total)} / {meta.total}
          </span>

          <Link
            href={`/admin/users?page=${page + 1}`}
            aria-disabled={page >= meta.totalPages}
            className={
              page >= meta.totalPages
                ? "pointer-events-none rounded-md px-4 py-2 text-sm font-medium text-gray-300 ring-1 ring-gray-200"
                : "rounded-md px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
            }
          >
            Sonraki
          </Link>
        </div>
      )}
    </div>
  );
}
