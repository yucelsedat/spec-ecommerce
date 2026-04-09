import Link from "next/link";
import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getDashboardStats } from "@/services/analytics.service";
import { DashboardStats } from "@/components/admin/DashboardStats";
import { LowStockAlert } from "@/components/admin/LowStockAlert";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const stats = await getDashboardStats();

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <DashboardStats
        totalUsers={stats.totalUsers}
        totalOrders={stats.totalOrders}
        totalRevenue={stats.totalRevenue}
      />

      <LowStockAlert products={stats.lowStockProducts} />

      {/* Recent Orders */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Orders</h2>
        {stats.recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500">No orders yet.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {["Order ID", "Customer", "Total", "Status", "Date"].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {stats.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-blue-600">
                      <Link href={`/admin/orders/${order.id}`}>
                        {order.id.slice(0, 8)}…
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{order.userEmail}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">${order.totalAmount}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(order.placedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
